// Entry point: wires the simulation, renderer, HUD, input, audio and saving
// together, and runs the main loop.
import { EVO_TIER_JOB } from './sim/evolve.js'; // (2.8.0) Evolutions; (2.12.3) job upgrades
import { aimPreview, skillPreview, previewKind } from './ui/aim.js';
import { FLOW } from './sim/signature.js'; // (1.74.15) Tempo's numbers, for its first-time tip
import { glossaryPage, filterGlossary } from './ui/glossary.js'; // (1.74.15) the game's words, again
import { gateLack, GATES, CAELUM_GATE_WAS } from './sim/gates.js'; // (1.47) a locked door says so before the press
import { cleanStash } from './sim/gearsources.js';
import { GEAR_SETS } from './sim/gear.js'; // (gear rework, stage 4)
import { LIB } from './sim/liberate.js'; // (gear rework, stage 7)
import { cleanShop, SHOP, TOKENS, PRIZES, PRIZE_BY_ID, RARITY_NAME, RARITIES as SHOP_RARITIES, prizePower, lookStat, powerText, ownStat } from './sim/shop.js'; // (1.46)
import { applyCursor, cursorSvg, CURSOR_STYLES, CURSOR_SIZES, CURSOR_COLORS, CURSOR_DEFAULT } from './ui/cursor.js'; // (1.45)
import { SKILL_SLOTS, skillKeys, keyToSlot, rebind, keyName, slotKey, setCurrentKeys, currentKeys, keyed, KEYS_VERSION } from './ui/skillkeys.js'; // (1.33)
import { TIERS, MAX_TIER, NIGHTMARE_TIER, TOP_TIER, tierLabel, tierShort, REACH_HOW, TIER_PLACES, NIGHTMARE_FIGHT, NM_CHAMPIONS, RIFT, DEEP, DEPTH_IDS, emberScale, primordialsOf, emberOf, MASTERY, CAELUM, animusShort } from './sim/endgame.js';
import { CONFIG, shownLevel } from './config.js';
import { ETERNAL } from './sim/eternal.js'; // (1.9.50) the help's drop notes
import { threadName } from './sim/loom.js'; // (1.10)
import { zenithEssencePerKill, World } from './sim/world.js';
import { trialWeek, weekIndexAt, buildTrialWorld, defaultBuild, validateBuild, trialScore, trialFinished, cleanCommand, TWISTS, WEEKLY_REWARD, bestTitle } from './sim/trial.js';
import { SIM_VERSION } from './sim/version.js';
import { TrialScreen, clock as trialClock } from './ui/trial.js';
import { loadHall, recordWave, recordRift, keepTrialRun, markTrialSent, loadTrialRuns } from './hall.js';
import * as trialApi from './net/trial-api.js';
import { CLASSES, CLASS_IDS } from './sim/classes.js';
import { JOB1 } from './sim/classskills.js'; // (1.91) the First Job
import { RANKS, rankOf, rankIndex, fmtEss, rankCss, BOARD_SCORE, BOARD_PAGE } from './sim/ranks.js'; // (1.21)
import { countNewCosmetics } from './ui/cosmetics.js'; // (1.21)
import { AUGMENTS } from './sim/augments.js';
import { Renderer } from './render/renderer.js';
import { loadStats, unpackGate, preloadGate } from './render/rigged.js';
import { Loading } from './ui/loading.js';
import { memoryOf, echoOf } from './lacuna/memory.js';
import { levelOf as lacunaLevelOf } from './lacuna/levels.js';
import { Hud, Tooltip, svg, questPins } from './ui/hud.js';
import { EXPEDITION, EXP_SHOP, fresh as expedFresh, collect as expedCollect, upgrade as expedUpgrade, buy as expedBuy, giveTo as expedGive, view as expedView } from './net/expedition.js'; // (2.6.1) Expeditions
import { isTown as isTownMap } from './sim/maps.js'; // (2.5.3) the Auction House, in any town
import { TAB_LEVEL as TAB_LEVEL_UI } from './sim/skilltree.js'; // (2.5.2) the Bookseller
import { guidePage } from './ui/guidepage.js'; // (2.5.1) the Guide (H)
import { aimsItself, handAimByDefault } from './sim/aim.js'; // (1.74.29) the per-skill aim list in Settings
import { Inventory, itemCell } from './ui/inventory.js';
import { nudge, clearNudge, nudgeShowing, nudgeFollow } from './ui/nudge.js'; // (2.6.9) glowing borders where to click
import { Town } from './ui/town.js';
import { renderSkillPage } from './ui/skillpage.js'; // (skills rework) the MapleStory-style skill page
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Voice } from './voice.js'; // (0.99)
import { Music } from './music/player.js';
import { MAP_SONG, BOSS_SONG, MAP_ID_SONG, fightSong } from './music/songs.js';
import { makeRecorded, RECORDED, RECORDED_FIGHT } from './music/recorded.js'; // (1.37)
import { MAPS, MAP_IDS, waygateName, sharedRoad, mapTier, buildMap } from './sim/maps.js';
import { REGIONS, REGION_IDS, regionOf, mapKind, mapLevels, regionBand, regionLinks, regionRoads, townOf as regionTown } from './sim/regions.js'; // (1.88); (1.92) a region's town
import { MILESTONE_AT, nextMilestone, milestoneSays } from './sim/milestones.js'; // (1.93)
import { REGION_PRIZE, ALL_REGIONS_PRIZE, regionLog } from './sim/regionlog.js'; // (1.93)
import { CASH_SHOP } from './sim/cashshop.js'; // (2.6.5)
import { DMG_SKINS } from './sim/dmgskins.js'; // (2.12.4) damage skins
import { drawNumber, numbersReady } from './ui/dmgnum.js'; // (2.13.1) drawn damage numbers
import { USE, BAG, BREW_IDS, HP_SIZES, MP_SIZES, potionPrice, useCount, useRoom, useSlots, useSays } from './sim/consumables.js';
import { MANA } from './sim/mana.js'; // (1.100) // (1.94); (1.99) the bags as MapleStory has them
import { FIELD, FIELD_BOSSES, fieldOn, fieldLevel, fieldBeaten, fieldWait } from './sim/fieldboss.js'; // (1.95)
import { AFFIXES } from './sim/endgame.js'; // (1.98) a trial foe's trait, in words
import { ENLIGHTEN, enlightOf, nextEnlighten, enlightWhy, job3Owed } from './sim/enlight.js'; // (1.98) the Third Job's trial
import { BOSSES, ENEMIES, LEVEL_BAND, expToNext } from './sim/defs.js';
import { deathVoice } from './deathvoice.js'; // (2.14.0)
import { BOSS_CP } from './sim/bosscp.js';
import { LEVELS_200 } from './sim/levels200.js';
import { FAR_BANDS } from './sim/farlands.js'; // (level 200) the Far Lands' page of the Votum map // (level 200) the Deep, Caelum and Lacuna on the Votum map // (level 200) the knocked-out screen says what a boss asks
import { WHEEL_EMOTES, STICKERS, STICKER_OF_BOSS, hasSticker } from './sim/emotes.js'; // (1.9)
import { drawSticker, stickerFace } from './ui/stickers.js';
import { TITLES, titlesShown, stickerShown } from './sim/titles.js';
import { fellowLevel, fellowshipBonus, FELLOW } from './sim/fellowship.js';
import { LINKS, LINK_IDS, LINK_SLOTS, LINK_LEVELS, linksOfSave, linkText } from './sim/links.js'; // (14 Dec)
import { CHAR_SLOTS, NAME_RX, isClassName, clsOfKey, keyOk, pathOf, pathTaken, newCharSave, burningNow } from './sim/chars.js'; // (15 Dec) characters
import { openWardrobe } from './ui/wardrobe.js';
import { gearLook } from './sim/appearance.js';
import { renderSelect, renderMake } from './ui/chars.js'; // (15 Dec) character select and creation
import { createCharStage } from './render/charstage.js'; // (2.3) the characters' models on the select screen
import { createTutor } from './ui/tutor.js'; // (2.4) guided tutorials, on screen
import { TUTORIALS } from './ui/tutorials.js'; // (2.4) and what each one shows
import { CUBES } from './sim/potentials.js'; // (14 Dec) cubes
import { SIGILS, SIGIL_IDS, SIGIL_DAILY, SIGIL_MAX, sigilForce, sigilNext, sigilStat, resonance, caelumNeed, DEPTH_RES } from './sim/sigils.js'; // (14 Dec) Sigils
import { COMPANIONS, BOND_JOBS } from './sim/companions.js';
import { FESTIVAL, FEST_DAILY, FEST_SHOP, FEST_BAR, festLeft, festivalOn, stallOpen, festivalAt, NIGHTS } from './sim/festival.js';
import { BREACH, BREACH_SHOP, BREACH_MILESTONES, breachPay, breachLevelFor, tearwovenChance, dayIndex, HUNT, huntWeek, huntsFor, huntEnds, BREACH_TWISTS, breachTwists, TWIST_AT } from './sim/breach.js';
import { QUESTS, QUEST_IDS, NPCS, SIGNS, SIGN_IDS, HERALD_LINES, QUEST_CATS } from './sim/story.js';
import { JOBS, JOB_LEVEL, TRIAL as JOB_TRIAL } from './sim/jobs.js';
import { AP_STATS, AP_NAMES, mainStats, apResetCost } from './sim/apstats.js';
import { BOSS_HALL, BOSS_HALL_IDS, DIFFS, DIFF_IDS, PAY, hallNow, hallWhy, dayOf } from './sim/bosshall.js'; // (level 200)
import { GAUNTLET, weekPlan, G_MODS, BOONS, DEPTH, depthMods, cleanGauntlet } from './sim/gauntlet.js'; // (2.16.0) the Echo Gauntlet
import { WORLD, worldBossName, worldBossKind, wbNow, worldTier, worldPool } from './sim/worldboss.js'; // (2.20.0) the World Boss
import { BOSS_MECH, BOUNTY as BOSS_BOUNTY, bountyFor, bossLevels } from './sim/bossing.js'; // (2.16.0)
import { HALL_PRE } from './sim/hallquests.js'; // (2.14.0) the roads to the Boss Hall's bosses
import { huntWeek as hallWeek, huntEnds as hallWeekEnds } from './sim/breach.js'; // (level 200) STR DEX INT LUK
import { HYPER, HYPER_IDS, HYPER_MAX, HYPER_BANDS, hyperPointsAt, hyperFree, hyperNextCost, hyperText, hyperResetCost, HYPER_FROM } from './sim/hyper.js'; // (level 200) // (1.24) Job Advancement
import { SPECS, specsFor, ROW_NEED, talentPointsAt } from './sim/talents.js';
import { CODEX, CODEX_ENTRIES, CODEX_ALL, codexFound } from './sim/codex.js'; // (1.77) the Chain Codex
import { TECH_TIERS, techPoints } from './sim/technique.js'; // (1.78) Techniques
import { twistText } from './sim/questtwist.js'; // (1.80) quest twists
import { TITLE_BY_ID } from './sim/titles.js'; // (1.77)
import { BORROWED, BORROW_SLOTS, OATH } from './sim/borrowed.js';
import { createTester } from './ui/tester.js'; // (1.105)
import { goalText, questSteps, questStepsHtml, questStepsLine, setGearClass, townOf, questMaps, clearTrackScope, shortDesc, descBlocks } from './ui/hud.js';
import { guideFallback, guideTarget, guideTo, guidePath, questWants, notReadyWhy } from './ui/guide.js'; // (1.26) the quest trail
import { fishSvg } from './ui/fishart.js'; // (1.69)
import { CREDITS as GAME_CREDITS } from './ui/credits.js'; // (1.71.1)
import { FISH, FISHES, FISH_BY_ID, FISH_RARITY, FISH_COLOR, FISH_WATER, WATER_NAME, fishStat, journalPower, pullPos } from './sim/fishing.js'; // (1.66)
import { WYRMS, WYRM_BY_ID, WYRM_RARITY, WYRM_COLOR, WYRM_AD, WYRM_ODDS, WYRM, IMMORTAL_WYRMS, wyrmPlums } from './sim/wyrms.js'; // (1.61) the Roost
import { RARITIES, itemName, STATS, formatStat, MISC, SLOTS, SLOT_NAMES, CACHES, CACHE_EARLY, upgradeCost, MAX_PLUS, plusCap, itemScore, TEMPER, temperChance, temperBreak, checkpointOf, plusMult, imprintWhyNot, imprintSand, lineTier } from './sim/items.js';
import { wishWhere } from './sim/wishwhere.js'; // (0.81.2)
import { keepFavour, tributeOf, FAVOUR, buildTierInfo, isKingdom, heroCapOf, KINGDOM, KEEP, HALLS, HALL_IDS, SETTLERS, CHAPTERS, RELIC_NAMES, cleanKeep, settlerLevel, wishText, wishGoal, lifeOfSave, troopStats, SKILLS, SKILL_IDS, SKILL_SLOT2, skillSlotSchool, skillSlotOpen, troopSupport, BLESSINGS, BLESSING_IDS, MIRACLES, MIRACLE_IDS, INCARNATE, STATUE, STATUE_KIT, STATUE_SKILLS, statueKit, statueCap, STATUE_TIERS, statueSkillOpen, TRIAL, troopGender, BUILD_IDS, buildMax, HERO_RARITY, HERO_RAR_MAX, NIGHT, FOES, OMENS, nightOmen, nightOmens, tideSpecials, RAID, raidLevel, HERO_SLOTS, HERO_SLOT_NAMES, heroWorn, WORKS, WORK_IDS, workHands, keepRates, BUILD_TIER, GROWTH, keepStage } from './sim/wishkeep.js';
import { steadyRatings } from './power.js';
import { PERKS, PERK_IDS, REBIRTH, rebirthBlock, perkRank } from './sim/rebirth.js';
import { WELL, CREDITS, MOMENTS, STORY_SO_FAR, JOB1_WAITING, questOpensAt } from './sim/story.js';
import { GLOWS, SPEC_LOOKS, specLookOk } from './sim/cosmetics.js';
import { RING_FOCUS, ringText, ringCost } from './sim/ring.js';
import { ringInfoHtml } from './ui/ringinfo.js';
import { BOUNTY, FRAGMENTS, REMNANT, EVENTS, EVENT_PAY, SIGIL } from './sim/surprises.js';
import { clearAllOffline, listSaveKeys, loadSave, storeSave as storeSaveNow, clearSave, loadSettings, storeSettings, loadAccount, storeAccount as storeAccountNow , exportSaves, exportCode, parseSaves, importSaves, describeSaves, backupNow, loadBackups, restoreBackup, missingProgress, claimSession, onSessionTaken, askPersistentStorage } from './save.js';
import { practiceSave, practiceBosses } from './sim/practice.js'; // (1.74.23) the Practice Yard
import { realmHero, realmGear } from './sim/realmhero.js'; // (2.12.0) the Test Realm
import { SPEC_RATINGS as MAIN_RATINGS, MAIN_QUESTIONS, findMain } from './ui/findmain.js'; // (2.16.8) Find your main
import { TRY_NEW, realmSetupHtml, realmPowerHtml, markRealmTried } from './ui/realm.js';
import { troveArrive } from './render/spawnfx.js'; // (2.15.2) collection arrivals
import { hallMute } from './hall.js';
// (1.74.23) While the Practice Yard is open nothing is written: not the hero's save, not the account.
let practiceOn = false;
// (2.12.0) While the Test Realm is open its hero and account go to a store of their own (never the real ones, never
// "stunned-": not exported, imported or cleared with the real saves). sim/realm.js says what the realm is.
let realmOn = false, realmMeta = () => ({});
const REALM_KEY = 'afterwish-test-realm-v1';
function realmLoad() { try { const o = JSON.parse(localStorage.getItem(REALM_KEY) || 'null'); return o && typeof o === 'object' ? o : null; } catch { return null; } }
function realmKeep(part) { const o = Object.assign(realmLoad() || {}, part); try { localStorage.setItem(REALM_KEY, JSON.stringify(o)); } catch { /* a private window: kept for this visit */ } return null; }
const storeSave = (...a) => (practiceOn ? null : realmOn ? realmKeep(Object.assign({ save: a[0] }, realmMeta())) : storeSaveNow(...a));
const storeAccount = (...a) => (practiceOn ? null : realmOn ? realmKeep({ account: a[0] }) : storeAccountNow(...a));
import { WEAPONS } from './sim/items.js';
import { ServerRoom } from './net/server-room.js';
import { startProbe } from './net/probe.js'; // (1.9.23)
import { SERVERS, serverHealth } from './net/servers.js';
import * as Online from './net/online.js';
import * as Casebook from './ui/casebook.js';
import * as AugPri from './ui/augpriority.js'; // (0.66) auto-pick augments
import { makeSnapshot, applySnapshot, receiveSnapshot, eventFor, ALLY_FX, compactEvents } from './net/sync.js';
import { FRIEND_CMDS } from './net/cmds.js';
import { popFresh, popTooSoon } from './ui/popguard.js';
import { createOpening, openingDue } from './ui/opening.js'; // (1.73) the opening
import { trovePage, troveButton, trovePrompt, troveWords, troveTip } from './ui/troves.js'; // (1.74) every subclass's collection
import { FB_FILES, shrinkImage, recordClip, uploadFile, sizeText } from './ui/feedbackfiles.js'; // (1.103) pictures and clips with feedback
import { goalsFor, nextGoal, GOAL_GROUPS, GOAL_FROM } from './ui/goals.js'; // (1.74.25) every chase in one place
import { TROVES, TROVE_COLOR } from './sim/troves.js'; // (1.74)
import { openingWorld } from './sim/opening.js';
import { makeBossCine } from './ui/bosscine.js'; // (1.83) boss fights, more like a film
import { makeRankings } from './ui/rankings.js'; // (2.20.0) the Rankings
import { STANCES as KIN_STANCES } from './sim/kin.js'; // (1.84) the Wishkin's stance colours
// (2.3) the live site has no offline play (Ko Ko: "Remove offline"); a copy of the game anywhere else keeps it, for testing
// Only the local development harness may start a standalone simulation.
// (2.6.5) the live site (and its GitHub Pages address): online only. Any other copy (this computer, a file, the
// playtest's own host) still plays offline. ChatGPT's 19 Dec version counted every host but localhost as live,
// which stopped the playtest bot (game.local) at the title.
// (2.6.8) the desktop app (its pages are afterwish://local/): Steam is its way in, and it is online only like the site
const DESKTOP = typeof location !== 'undefined' && location.protocol === 'afterwish:';
const LIVE_SITE = typeof location !== 'undefined' && (DESKTOP || /(^|\.)(stunnedgames\.net|github\.io)$/i.test(location.hostname));
if (typeof document !== 'undefined') document.body.classList.toggle('live-site', LIVE_SITE);
const charStage = createCharStage();
const MENU_SCREENS = new Set(['title', 'worlds', 'chars', 'charmake', 'channels', 'transfer']); // (2.3.1) screens with no game world behind them

const $ = (id) => document.getElementById(id);
const SLOT_LABEL = { q: 'Cleave', w: 'Whirlwind', e: 'Breakthrough', r: 'Skyfall', parry: 'Parry', hero: 'Hero' };

// (0.57.8) The address the page opened with, before anything tidies it.
const BOOT_SEARCH = typeof location !== 'undefined' ? location.search : '';
const BUILT = typeof __VERSION__ !== 'undefined' ? __VERSION__ : '';
/**
 * (0.57.8) Some browsers (Firefox, Safari) may hand back their cached copy of the page on a reload,
 * so the game stays on the old version. Going to a changed address always fetches the page again.
 * `extra` adds to the address; `drop` takes away.
 */
function loadFresh(extra = {}, from = location.search) {
  const q = new URLSearchParams(from);
  for (const [k, v] of Object.entries(extra)) {
    if (v === null || v === undefined || v === false) q.delete(k);
    else q.set(k, String(v));
  }
  q.set('r', Date.now().toString(36));
  location.replace(location.pathname + '?' + q.toString() + location.hash);
}
/** (0.57.8) Take our own markers back out of the address once they have done their job. */
function tidyAddress(keys) {
  try {
    const q = new URLSearchParams(location.search);
    let changed = false;
    for (const k of keys) if (q.has(k)) (q.delete(k), (changed = true));
    if (changed) history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash);
  } catch (err) {
    /* (no history: leave it) */
  }
}
/**
 * (0.57.8) On opening, ask the site (past every cache) which version is newest. If this page is
 * older, load the newest at once, in any browser. `nv` remembers that we already tried for that
 * version, so a website still publishing it cannot cause a loop.
 */
async function checkNewest() {
  tidyAddress(['r']);
  if (!/^https?:$/.test(location.protocol) || !BUILT) return;
  let latest = null;
  try {
    const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    latest = res.ok ? (await res.json()).version : null;
  } catch (err) {
    return; // (offline: play this one)
  }
  const tried = new URLSearchParams(BOOT_SEARCH).get('nv');
  if (latest && latest !== BUILT && tried !== latest) return loadFresh({ nv: latest }, BOOT_SEARCH);
  tidyAddress(['nv']);
}
checkNewest();

/** (1.106) Pictures in the page still on their way (a lazy one excepted: it loads when looked at). */
function picturesPending(root = document) {
  let n = 0;
  if (!root) return 0;
  for (const im of root.querySelectorAll('img')) {
    if (im.loading === 'lazy' || !im.getAttribute('src') || im.closest('#boot')) continue;
    if (!im.complete) n++;
  }
  return n;
}

function start(hot = {}) {
  // (1.5) the loading screen (in the page from the first moment): gone once the title is up; back on the way into the
  // world, and on arriving somewhere whose people are still loading, until they are ready to be drawn
  const loading = new Loading([
    'Space parries: just as a blow lands, for a perfect parry. Shift dashes.',
    'Hold a skill key to see where it lands; let go to cast. Right-click puts it down.',
    'Tab opens your gear: a green arrow marks an upgrade, and "Equip every upgrade" wears them all.',
    `L opens your skills; at level ${CONFIG.SPEC_LEVEL} your instructor in Haven lets you choose a subclass.`, // (1.32) it said level 10 (it has been 20 since 1.31.2)
    'Haven heals you. Stand in a blue portal to travel on.',
    'Your skill bar fills row by row as you level: Q W E R, then A S D F, then Z X C V. A locked skill shows the level it opens at.', // (1.84)
    'Wishstruck: any enemy near your level may leave something far above what should fall there. It is rare. Keep fighting.', // (1.32)
    'Auto-scrap never takes an Immortal, a set piece or a locked piece. Tick a rarity under Never scrap to keep it safe too.',
    'Beat the Stillness at the bottom of the Deep and the crack on the Verge opens: Chapter 2, Lacuna.', // (2.17.0) it was all four Granted
  ]);
  const arrive = (title, { min = 500, max = 15000 } = {}) => { // (1.106) longer: a first visit on a slow line loads a lot
    loading.show(title);
    // (1.9.21) the scene's shaders too, compiled before it lets go; again once every model is in, for theirs
    let sceneJob = null, warmedAll = false, drawnOnce = false, quietSig = '', quietAt = performance.now(), quiet = false, redrawAt = 0;
    // (1.70.2) what the first fights need (drops' models, one of every effect), started with the screen: in 1.70.1 it waited
    // for everything else, and a slow load that ran out the screen's time never reached it
    if (renderer.fightWarm) renderer.fightWarm(world);
    return loading.until(() => {
      const r = loadStats.started ? loadStats.done / loadStats.started : 1;
      const warm = !renderer.warm || renderer.warm.stats.pending === 0;
      if (!sceneJob && renderer.warmScene) sceneJob = renderer.warmScene();
      if (r >= 1 && warm && sceneJob && !sceneJob.pending && !warmedAll) {
        warmedAll = true;
        sceneJob = renderer.warmScene(); // everything is in the scene now: whatever is new compiles too
      }
      const shaders = !sceneJob || !sceneJob.pending;
      // (1.58) and quiet: Ko Ko's lag report (1.57, the Wishkeep on the server) showed the screen lifting at 0.8 s and new
      // meshes and pictures still arriving at 1.5 s (a 517 ms frame). It now waits until nothing new has gone to the
      // graphics card, and no model has started loading, for 0.7 s.
      { const I = renderer.renderer.info, sig = `${(I.programs || []).length}/${I.memory.geometries}/${I.memory.textures}/${loadStats.started}/${renderer.views ? renderer.views.size : 0}`; const nowQ = performance.now(); if (sig !== quietSig) { quietSig = sig; quietAt = nowQ; if (drawnOnce && nowQ - redrawAt > 300) { redrawAt = nowQ; if (renderer.warmDraw) renderer.warmDraw(); } } quiet = nowQ - quietAt > 700; }
      if (r >= 1 && warm && warmedAll && shaders && !drawnOnce) { drawnOnce = true; if (renderer.keepShaders) renderer.keepShaders(); if (renderer.warmDraw) renderer.warmDraw(); } // (1.52) every mesh and picture sent to the graphics card now, not when it first comes into view
      const pics = picturesPending(); // (1.106) and every picture on the screen (skill icons, faces) is in
      return r >= 1 && warm && warmedAll && shaders && quiet && pics === 0 ? 1 : 0.15 + 0.75 * r * (shaders ? (quiet ? (pics ? 0.97 : 1) : 0.95) : 0.9);
    }, { min, max, stall: 10000 }); // (1.106) it waits as long as loading moves (10 s with nothing new lets it go)
  };
  // (1.96) Moving between maps without a loading screen. Ko Ko, 13 December 2026: "Can you make teleporting across
  // various maps instant without a loading time every map players change? Maybe 1 big load going to each region. I
  // want moving across maps to be instant just like maplestory".
  // What the wait was: building a map's scenery takes about a tenth of a second; the rest (a second or more, every
  // time, even back to a map just left) was the loading screen holding until every model was in, every shader
  // compiled and the graphics card had gone quiet (1.52, 1.58: without it a new map hitched as those arrived).
  // Now that is done once a region: arriving in a region not yet loaded this visit to the game, the loading screen
  // stays up while the scenery of every map in the region is built once behind it (which loads their enemies' and
  // people's models and compiles their shaders). After that, a map already loaded is shown at once, with no screen.
  const warmMaps = new Set(); // maps whose models and shaders the graphics card already has
  const warmWhy = { quick: 0, region: 0, single: 0 }; // (for the checks, and the Performance log)
  /** Can this arrival skip the loading screen? */
  const quickArrival = (map) => !!map && warmMaps.has(map.id) && !loading.open; // (its own models stay loaded once they are in; others still on their way do not hold it up)
  /** The other maps of a map's region that a loading screen should take in while it is up. */
  const regionRest = (map) => {
    const rid = map && regionOf(map.id);
    if (!rid || !REGIONS[rid]) return [];
    return Object.keys(REGIONS[rid].maps).filter((id) => id !== map.id && !warmMaps.has(id) && MAPS[id] && id !== 'town'); // (Haven is built for who stands in it: it loads when walked into)
  };
  const nextFrame = () => new Promise((res) => requestAnimationFrame(res));
  /**
   * Behind the loading screen: build each other map of the region once, long enough for its models to be asked for
   * and its shaders compiled, then leave the last word to `after` (which builds the map the hero is really on).
   * Gives up quietly if the hero has moved on, or after `budget` ms: whatever was not reached loads when walked into.
   */
  async function warmRegion(target, after, budget = 6000) { // (a hero just arrived is safe for 8 seconds: sim/gates.js ARRIVE)
    const rest = regionRest(target), t0 = performance.now(), done = [];
    try {
      for (let i = 0; i < rest.length; i++) {
        if (world.map !== target || performance.now() - t0 > budget) break;
        loading.set(0.05 + (0.6 * i) / rest.length);
        let m = null;
        try { m = buildMap(rest[i]); } catch { m = null; }
        if (!m) continue;
        renderer.setMap(m);
        const job = renderer.warmScene ? renderer.warmScene() : null;
        const t1 = performance.now();
        while (job && job.pending && performance.now() - t1 < 2500) await nextFrame();
        if (renderer.warmDraw) renderer.warmDraw();
        await nextFrame();
        done.push(rest[i]);
        warmMaps.add(rest[i]); // its scenery has been built and its shaders compiled; a model still on its way shows when it is in
      }
    } catch (err) { console.warn('region load', err); }
    if (world.map === target) after(done);
  }

  const canvas = $('game');
  let renderer;
  try {
    renderer = new Renderer(canvas);
    renderer.labelAt = (x, y) => { try { return hud.labelAt(x, y); } catch { return null; } }; // (1.74.29) a name tag counts as the thing it names
    // (1.70.2) a fight is on: an enemy alive within 16 m of the hero (ahead-of-need model loading waits for calm)
    preloadGate.calm = () => { try { const p = world && world.player; if (!p || !world.enemies) return true; for (const e of world.enemies) if (e && !e.dead && e.hp > 0 && Math.abs(e.x - p.x) < 16 && Math.abs(e.z - p.z) < 16) return false; return true; } catch { return true; } }; // (2.5.3) safe before the world exists (a hero's looks are asked for while the page starts)
    renderer.keepTier = () => (world && world.player && world.player.keep ? world.player.keep.tier : 1); // (0.81) people walking about the keep
    renderer.keepStage = () => (world && world.player && world.player.keep ? keepStage(world.player.keep) : 0); // (0.82.1) and more as it grows
  } catch (err) {
    window.awBootError?.(/webgl|context/i.test(err.message)
      ? 'Afterwish needs WebGL 2. Enable hardware acceleration in your browser, restart it and try again.'
      : 'The 3D renderer could not start. ' + err.message);
    $('btn-explore').disabled = true;
    console.error(err);
    return;
  }
  // (0.56.2) Models load ahead of time, a couple at once, so nothing appears as blocks first: the
  // heroes and the Echo Ring's roster shortly after the page opens; each map's own when you arrive.
  setTimeout(() => {
    renderer.preloadHeroes(); // (2.5.3) the four classes only (and the Echo Ring's roster no more: it loads when you go there)
  }, 800);

  const sfx = new Sfx();
  const tooltip = new Tooltip();

  const settings = Object.assign(loadSettings(), hot.settings || {});
  // (1.33) which key casts which skill (src/ui/skillkeys.js): the player's own, kept with the other settings
  // (1.36.1) the bar's places follow the default keys (three rows as the keyboard lies): keys saved under an older
  // layout are put back to the defaults once, so what the bar shows is what the hand finds
  if (settings.skillKeysV !== KEYS_VERSION) { if (settings.skillKeys) delete settings.skillKeys; settings.skillKeysV = KEYS_VERSION; storeSettings(settings); }
  let skillKeyMap = keyToSlot(skillKeys(settings.skillKeys));
  let drawSkillKeys = () => {};
  setCurrentKeys(skillKeys(settings.skillKeys));
  const applySkillKeys = () => {
    const keys = skillKeys(settings.skillKeys);
    skillKeyMap = keyToSlot(keys);
    setCurrentKeys(keys);
    if (typeof hud !== 'undefined' && hud && hud.refreshKeys) hud.refreshKeys();
    drawSkillKeys();
  };
  settings.parryPreset = CONFIG.DEFAULT_PARRY_PRESET; // (0.61) Standard for everyone
  sfx.setVolume(settings.volume);
  sfx.setMuted(settings.muted);
  const voice = new Voice(); // (0.99) the game's people, out loud
  voice.volume = settings.voiceVolume ?? 0.8;
  voice.muted = !!settings.muted;
  // Background music: one original theme per map, plus the arena's battle theme.
  const music = new Music();
  music.setVolume(settings.musicVolume ?? 0.25);
  music.setMuted(settings.muted);
  // Browsers only allow sound after a click, so the first click anywhere switches audio on.
  window.addEventListener('pointerdown', () => {
    sfx.unlock();
    if (!music.ctx && sfx.sampler) music.sampler = sfx.sampler; // (1.2) one set of recorded instruments for both
    music.attach(sfx.ctx);
  });
  // (1.79.1) A small secret: the Wishkin beside the title hops when clicked, with a squeak; every fifth hop is a flip.
  {
    const bun = document.querySelector('#title .lg-mascot');
    let hops = 0, lastHop = 0, airborne = false;
    // (1.81.1) Ko Ko: "the rabbit png can be dragged": a press that moves a little picked the picture up instead of clicking
    if (bun) for (const ev of ['dragstart', 'mousedown']) bun.addEventListener(ev, (e) => e.preventDefault());
    if (bun) bun.addEventListener('click', () => {
      // (1.79.2) Ko Ko: "only let players click the rabbit after it lands from a jump so it won't spazz out"
      if (airborne) return;
      const now = performance.now();
      hops = now - lastHop < 2500 ? hops + 1 : 1; // a run of hops counts on; a pause starts again
      sfx.unlock();
      sfx.boing(hops);
      bun.classList.remove('hop', 'flip');
      void bun.offsetWidth; // (so the same hop plays again)
      const flip = hops % 5 === 0;
      bun.classList.add(flip ? 'flip' : 'hop');
      airborne = true; // until it lands (the hop's length in style.css; a timer, so reduced motion lands too)
      setTimeout(() => { airborne = false; lastHop = performance.now(); }, flip ? 850 : 600);
    });
  }
  // Graphics quality (0.34). Auto starts on High and steps down once or twice if frames are slow.
  // (0.54.9) without the graphics chip, Auto starts at the bottom, and says why the game is slow
  const softGPU = renderer.softwareGPU();
  const GFX_STEPS = ['high', 'medium', 'low', 'lowest'];
  const GFX_NAMES = { high: 'High', medium: 'Medium', low: 'Low', lowest: 'Very low' };
  const gfx = { level: settings.graphics === 'auto' ? (softGPU ? 'lowest' : 'high') : settings.graphics, t: 0, frames: 0, warm: 3, drops: 0 };
  let fbFps = 60; // (1.86) the frame rate, smoothed, for the Feedback button
  renderer.setQuality(gfx.level); document.body.dataset.gfx = gfx.level; // (1.11.8) the page follows the graphics level (CSS)
  if (softGPU) {
    const w = document.getElementById('gpu-warn');
    if (DESKTOP) w.innerHTML = '<b>Afterwish is drawing without your graphics card</b>, so it will be slow. Update your graphics driver; on a laptop, plug it in, and in Windows Settings → Display → Graphics, set Afterwish to High performance. (Until then, Auto graphics starts on Very low.)'; // (2.6.8) the app has no browser settings
    else w.innerHTML = '<b>This browser is drawing the game without your graphics card</b>, so it will be slow. Turn on <b>hardware acceleration</b>: in Chrome, Settings → System → "Use graphics acceleration when available" (in Opera: Settings → Browser → System), then restart the browser. On a laptop, plug it in, and in Windows Settings → Display → Graphics, set the browser to High performance. (Until then, Auto graphics starts on Very low.)';
    w.classList.remove('hidden');
  }

  // One character per class, used in both exploration and the arena.
  if (!CLASSES[settings.cls]) settings.cls = 'warrior';
  // Only the newest tab saves. An older tab left open (say, from before an update) would
  // otherwise write its out-of-date progress over everything when it is closed or hidden.
  claimSession();
  let stale = false;
  onSessionTaken(() => {
    stale = true;
    if (mode === 'play') setMode('pause');
    $('stale-tab').classList.remove('hidden');
  });
  $('btn-stale-reload').addEventListener('click', () => loadFresh());
  backupNow('when the game started');
  let lastBackup = Date.now();
  /** (15 Dec) The character being played: its key (a class's own for the four first heroes, else its subclass's). */
  const charKey = () => (settings.char && keyOk(settings.char) && clsOfKey(settings.char) === settings.cls ? settings.char : settings.cls);
  let save = hot.save || loadSave(charKey());
  if (save) askPersistentStorage();
  // Gold and arena tickets belong to the account, so both characters share them.
  const account = hot.account || loadAccount() || { gold: save?.gold || 0, tickets: CONFIG.START_TICKETS };
  account.casebook = Casebook.freshBook(account.casebook); // The Casebook (0.56): the account's, every class and every life
  // (0.56.4) Signs are read once per account: everything any class has read counts for all of them.
  if (!Array.isArray(account.signs)) {
    const seen = new Set();
    for (const k of listSaveKeys()) for (const id of (loadSave(k) || {}).signs || []) seen.add(id); // (15 Dec) every character's
    account.signs = [...seen];
  }
  let caseSel = null; // the page open in the Casebook
  let caseShift = false; // Shift held: the other view, for as long as it is held
  let caseSaveT = null;
  let caseScanAt = 0;
  /** (1.5) What the hero has become in Lacuna (this browser's story there): his level and Memories, for the echo. */
  function lacunaEchoNow() {
    try {
      const s = JSON.parse(localStorage.getItem('lacuna-story-v1') || 'null');
      if (!s) return null;
      const level = lacunaLevelOf(s.xp || 0).level;
      return { level, memory: memoryOf({ stage: s.stage, vesper: s.vesper, phase: s.phase, level, rift: (s.gear && s.gear.rift) || 0 }) };
    } catch {
      return null;
    }
  }
  let upSeen = { world: null, ids: new Set() }; // (2.12.3) the job upgrades a hero had when its world was made (jobUpgradeNews)
  function makeWorld(opts) {
    // (1.5) the echo of the other side rides on the save (so a server world honours it too)
    if (opts && opts.save) { const e = lacunaEchoNow(); if (e) opts.save.lacunaEcho = e; }
    if (realmOn && opts && !opts.practice) { const R0 = realmLoad() || {}; opts = Object.assign({ realm: { exp: R0.exp || 1, cd: R0.cd == null ? 1 : R0.cd } }, opts); } // (2.12.0) the Test Realm's counts and EXP rate
    const w = new World(Object.assign({ parryPreset: settings.parryPreset, cls: settings.cls, signs: account.signs, castTimes: true }, opts)); // (1.70) cast times, in play
    if (w.player?.tut?.length) tutMark(w.player.tut); // (2.4) what this hero has seen, for every other
    renderer.setHeroClass(w.cls);
    if (w.player) renderer.preloadHeroes(w.cls, w.player.spec); // (2.5.3) its own form and looks
    setGearClass(w.cls);
    w.player.autoAttack = settings.autoAttack !== false;
    w.player.gold = account.gold;
    w.player.tickets = account.tickets;
    w.player.acctRebirths = account.rebirths || 0; // Rebirth (0.43): every hero's EXP grows with the account's rebirths
    w.player.lives = realmOn ? {} : browserLives(); // (0.63) Mastery: this browser's other classes ((2.12.0) a realm hero's account has none)
    w.player.keep = cleanKeep(account.keep); // (0.80) the account's Wishkeep
    w.player.shop = cleanShop(account.shop); // (1.46) the account's Wish Tokens and prizes
    w.player.stash = cleanStash(account.stash); // (gear rework, stage 4) the account's storage
    w.player.fellows = realmOn ? {} : browserFellows(); // (1.9.15) Fellowship: this browser's other classes, by level
    w.recalcStats();
    if (w.jobUpgradesOn) upSeen = { world: w, ids: new Set(w.jobUpgradesOn().map((u) => u.slot + ':' + u.id).concat(w.awakeningsOn ? w.awakeningsOn().map((A) => A.slot + ':aw') : [])) }; // (2.12.3) what this hero already had
    return w;
  }
  /** (1.9.15) Fellowship: each class's level in this browser (Beyond levels count). (15 Dec) Its highest character's. */
  function browserFellows() {
    const out = {}, me = charKey();
    for (const k of listSaveKeys()) {
      if (k === me) continue;
      const s = loadSave(k), c = clsOfKey(k);
      if (s && c) out[c] = Math.max(out[c] || 0, fellowLevel(s));
    }
    return out;
  }
  /**
   * (0.63) What this browser's characters have done in the Deep, class by class, and their Ember. (15 Dec) Every character
   * but the one played lends its Link Skill record (Link Skills come from your other characters, of any class).
   */
  function browserLives() {
    const out = {}, me = charKey();
    for (const k of listSaveKeys()) {
      const s = loadSave(k), c = clsOfKey(k);
      if (!s || !c) continue;
      if (k === c && (s.rebirth || lifeOfSave(s).caelum)) out[c] = Object.assign(out[c] || {}, { prim: primordialsOf(s.rebirth), ember: emberOf(s.rebirth), open: !!(s.rebirth && s.rebirth.act3 && s.rebirth.act3[MASTERY.quest]), act3: !!(s.endings && s.endings.self > 0 && s.rebirth && s.rebirth.n >= 1), ...lifeOfSave(s) }); // (0.70.5); (0.80) what it gives the Wishkeep
      if (k === me) continue;
      const o = (out[c] = out[c] || { prim: [], ember: 0 });
      o.links = o.links || {};
      for (const [sp, lv] of Object.entries(linksOfSave(s))) o.links[sp] = Math.max(o.links[sp] || 0, lv); // (14 Dec) Link Skills
    }
    return out;
  }
  let world = makeWorld({ save });

  // mode: 'title' | 'town' | 'play' | 'pause' | 'gear' | 'augment' | 'defeat'
  // (1.54) where each subclass's painting sits in its square on the subclass page (percent from the top: by its face)
  // (2.13.4) and across: Ko Ko, "pause menu character portrait for wind runner is wrong": the Windrunner leans in from
  // the left of his painting, so a tall crop down the middle cut his face off
  const PORTRAIT_FOCUS_X = { windrunner: 22, berserker: 42 };
  const PORTRAIT_FOCUS = { berserker: 12, bulwark: 0, samurai: 0, sharpshooter: 0, windrunner: 15, grovekeeper: 15, assassin: 18, shadowdancer: 12, corsair: 9, pyromancer: 18, frostbinder: 3, leymage: 15 };
  let mode = 'title';
  let rebirthSure = false; // the rebirth button's "Are you sure?" (0.66: reset by setMode and after 6 s)
  let rebirthSureT = 0;
  let gearReturn = 'play';
  let talkTo = null; // the person being talked to
  let reading = null; // the sign being read
  let talkNote = ''; // what they say after you hand a quest in
  let pendingTalk = null; // { id, until }: a person or sign you right-clicked and are walking to
  // (2.14.0) a tutorial walking the hero somewhere: movement and skills wait until it arrives (Esc takes over).
  // Ko Ko: "guides/ tutorials that auto move players should not allow movement inputs temp and do almost everything for
  // the player to avoid bugs". It ends on arrival, when the walk is given up (pendingTalk gone), or after 25 s.
  let guideWalk = null; // { id, name, at, lastX, lastZ, still }
  function startGuideWalk(o) {
    actions.walkToInteract(o);
    guideWalk = { id: o.id, name: o.name || '', at: performance.now(), lastX: world.player.x, lastZ: world.player.z, still: 0 };
  }
  // (2.14.0) EXP gained, as MapleStory says it: a short line in the corner for each kill's worth (gains within a fifth of
  // a second are one line), fading after a few seconds, five at most. Read from the hero's EXP, so it counts every
  // source the same way. Off in a menu, the Test Realm's level buttons (a jump of a level or more) and on level 200.
  let expSeen = null, expPend = 0, expPendAt = 0, expEl = null;
  function expLogFrame(now) {
    const p = world && world.player;
    if (!p || mode !== 'play' || world.mode !== 'explore') { expSeen = null; return; }
    if (!expSeen || p.level !== expSeen.level) { expSeen = { level: p.level, exp: p.exp }; return; } // (a level up: the next line counts from its new bar)
    const d = p.exp - expSeen.exp;
    expSeen.exp = p.exp;
    if (d > 0) { if (!expPend) expPendAt = now; expPend += d; }
    if (expPend && now - expPendAt > 200) {
      if (!expEl) { expEl = document.createElement('div'); expEl.id = 'exp-log'; document.body.appendChild(expEl); }
      const need = expToNext(p.level), pct = need ? (expPend / need) * 100 : 0;
      const li = document.createElement('div');
      li.className = 'exp-line';
      li.textContent = `+${expPend.toLocaleString()} EXP${pct >= 0.01 ? ` (${pct < 1 ? pct.toFixed(2) : pct.toFixed(1)}%)` : ''}`;
      expEl.appendChild(li);
      while (expEl.children.length > 5) expEl.firstChild.remove();
      setTimeout(() => li.classList.add('gone'), 2600);
      setTimeout(() => li.remove(), 3200);
      expPend = 0;
    }
  }
  // (2.14.0) the hero's footsteps (Kenney's RPG Audio, CC0): quiet, a step every third of a second at a run (slower at a
  // walk), never the same take twice running, none in a menu, a scene, dead, dashing or leaping.
  const STEPS = ['step0', 'step2', 'step4', 'step5', 'step7', 'step9'];
  let stepAt = 0, stepLast = -1, stepPos = null;
  function stepFrame(now) {
    const p = world && world.player;
    if (!p || mode !== 'play' || sceneOn || p.dead || p.dash || p.leap) { stepPos = null; return; }
    const moved = stepPos ? Math.hypot(p.x - stepPos.x, p.z - stepPos.z) : 0;
    stepPos = { x: p.x, z: p.z };
    if (moved < 0.02 || moved > 1.5) return; // standing, or carried (a warp, a map change)
    const gap = p.walkPace ? 470 : 330;
    if (now - stepAt < gap) return;
    stepAt = now;
    let k = Math.floor(Math.random() * STEPS.length);
    if (k === stepLast) k = (k + 1) % STEPS.length;
    stepLast = k;
    sfx.clip(STEPS[k], { vol: 0.16, rate: 0.92 + Math.random() * 0.16 });
  }
  // (2.14.6) Walk there: the guide line walked for you, leg by leg, as MapleStory's auto-path. Ko Ko: "guides/ tutorials
  // that auto move players should not allow movement inputs temp and do almost everything for the player". Each leg is a
  // guided walk (the keys wait; Esc takes over): to a portal and through it, to the Waygate or a waystone and on to where
  // it goes, to someone (and the conversation opens), or to where a quest's work is. It stops there, when the hero is
  // struck, after two minutes, or when the line has nowhere to go.
  let trailNow = null, autoWalk = null, walkEl = null;
  function walkBtn() {
    const show = !!trailNow && mode === 'play' && !!world && world.mode === 'explore' && !world.trial && !(world.player && world.player.dead) && !(net && net.role === 'client' && !net.server); // (not a friend's hero in someone else's room: the host walks the map)
    if (!walkEl) {
      if (!show) return;
      walkEl = document.createElement('button');
      walkEl.id = 'walk-there'; walkEl.type = 'button';
      walkEl.addEventListener('click', () => { walkEl.blur(); if (autoWalk) stopAutoWalk(); else startAutoWalk(); });
      const sw = $('guide-switch'); (sw && sw.parentNode ? sw.parentNode : document.body).insertBefore(walkEl, sw ? sw.nextSibling : null);
    }
    walkEl.classList.toggle('hidden', !show && !autoWalk);
    if (show && !settings.walkTold && !tutor.active && !sceneOn && !opening.active && world.player.level >= 2) { // (once, for the account's browser)
      settings.walkTold = true; storeSettings(settings);
      hud.hint('Walk there, beside the guide line, walks it for you: through portals and the Waygate to where your quest wants you. Esc stops it.', 9);
    }
    { const sw = $('guide-switch'), r = sw && !sw.classList.contains('hidden') ? sw.getBoundingClientRect() : null; if (r && r.width) { const top = Math.round(r.top) + 'px', right = Math.round(innerWidth - r.left + 6) + 'px'; if (walkEl.style.top !== top) walkEl.style.top = top; if (walkEl.style.right !== right) walkEl.style.right = right; } } // beside the guide's line
    const txt = autoWalk ? 'Stop walking' : 'Walk there';
    if (walkEl.textContent !== txt) walkEl.textContent = txt;
    walkEl.title = autoWalk ? 'Stop the walk (Esc does too)' : 'Walk the guide line for me: to the next place, through portals and the Waygate, and talk to whoever is at the end';
  }
  function startAutoWalk() {
    if (!trailNow) return;
    // (2.15.0) the whole walk says so, between legs and maps too (Ko Ko: "letting players know they are auto pathing,
    // which is cancelled upon clicking esc [tip included on how to cancel]")
    const q = trailNow.id && QUESTS[String(trailNow.id).replace('+', '')];
    autoWalk = { at: performance.now(), next: 0, label: q ? `"${q.name}"` : 'where the guide leads' };
    autoWalkFrame(performance.now()); walkBtn();
  }
  function stopAutoWalk(why) {
    if (!autoWalk) return;
    autoWalk = null;
    guideBanner(null);
    if (guideWalk && guideWalk.auto) { guideWalk = null; pendingTalk = null; guideBanner(null); if (world) world.command({ type: 'stop' }); }
    if (why) hud.feedText(why);
    walkBtn();
  }
  function autoWalkFrame(now) {
    if (!autoWalk) return;
    if (!guideWalkOn() && mode === 'play') guideBanner(autoWalk.label); // (2.15.0) between legs, the banner stays
    if (now - autoWalk.at > 120000) return stopAutoWalk('The walk stopped: it was taking too long.');
    if (mode === 'travel' && autoWalk.to) { const to = autoWalk.to; autoWalk.to = null; setMode('play'); applyNow({ type: 'travel', to }); autoWalk.next = now + 1500; return; } // (on a Waygate or a waystone: on to where it goes)
    if (mode === 'talk') return stopAutoWalk(); // arrived, and talking
    if (loading.open || mode !== 'play' || !world || !world.player || sceneOn) return; // (between maps: wait)
    if (world.player.dead) return stopAutoWalk();
    if (autoWalk.map !== world.map.id) {
      // a new map: one already walked through on this walk means the way goes round in a circle (the line's next step
      // from there leads back): stop rather than walk it for ever
      autoWalk.seen = autoWalk.seen || [];
      if (autoWalk.map && autoWalk.seen.includes(world.map.id)) return stopAutoWalk('The walk stopped: the way led back where it came from. Follow the line yourself from here.');
      if (autoWalk.map) autoWalk.seen.push(autoWalk.map);
      autoWalk.map = world.map.id;
    }
    if (now < autoWalk.next || guideWalkOn()) return; // a leg under way
    if (autoWalk.portal) {
      // standing in a portal: it takes a moment to carry you (and Haven's town portals the same)
      if (!autoWalk.portal.arr) autoWalk.portal.arr = now;
      if (world.map.id === autoWalk.portal.map && now - autoWalk.portal.arr < 8000) return;
      autoWalk.portal = null;
    }
    if (autoWalk.to) { const to = autoWalk.to; autoWalk.to = null; applyNow({ type: 'travel', to }); autoWalk.next = now + 1500; return; } // stood on it, no menu: go
    const T = trailNow && trailNow.t;
    if (!T) return stopAutoWalk(autoWalk.legs ? null : 'Nowhere to walk to from here.');
    autoWalk.legs = (autoWalk.legs || 0) + 1;
    autoWalk.next = now + 400;
    if (T.npc) { const o = world.interactables().find((x) => x.id === T.npc); if (o) { startGuideWalk(o); guideWalk.auto = true; return; } }
    const qn = trailNow.id && QUESTS[String(trailNow.id).replace('+', '')], name = T.portal && MAPS[T.portal] ? MAPS[T.portal].name : T.gate ? 'the Waygate' : T.stone ? 'the waystone' : T.foe || T.fight ? 'the fight' : qn ? `"${qn.name}"` : 'the place';
    if (T.gate || T.stone) autoWalk.to = T.gate || (T.stone === true ? 'town' : T.stone);
    if (T.portal) autoWalk.portal = { map: world.map.id };
    if (T.foe || T.fight || (!T.portal && !T.gate && !T.stone)) autoWalk.last = true; // the last leg: there is the end of it
    startGuidePoint(T.x, T.z, name); guideWalk.auto = true;
    if (autoWalk.last) autoWalk.endAt = { x: T.x, z: T.z, r: Math.max(1.5, (T.r || 2) - 0.5) };
  }
  let mkEl = null, mkT = 0; // (2.14.6) the Multi Kill line
  let comboT = 0; // (2.15.2) the kill streak's counter, hidden when the streak lapses
  // (2.14.14) Drink for me (Settings): a potion under 40% health, a mana potion under 25% mana, as a MapleStory pet
  // drinks them; sent as the 1 and 2 keys send them, so the world's own rules (cooldowns, what is carried) apply.
  let autoPotAt = 0, autoPotRest = 0;
  // (2.15.0) the Drink for me tutorial's buttons (in its card), and when it comes: the first time health runs under 40%
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-autopot]'); if (!b) return;
    settings.autoPot = b.dataset.autopot === 'on'; settings.autoPotAsked = true; storeSettings(settings);
    const ap = $('auto-pot'); if (ap) ap.checked = settings.autoPot;
    sfx.ui();
    if (settings.autoPot) hud.feedText('Drink for me is on (Inventory, Use tab).');
  });
  function autoPotFrame(now) {
    if (!settings.autoPot && !settings.autoPotAsked && !tutSeenSet().has('autopot') && now >= autoPotAt && mode === 'play' && world && world.mode === 'explore' && !world.trial && world.player && !world.player.dead && world.player.stats && world.player.level >= 8 && world.player.hp < world.player.stats.maxHp * 0.4 && !tutor.active) {
      autoPotAt = now + 1000;
      teach('autopot');
    }
    if (!settings.autoPot || now < autoPotAt || now < autoPotRest || mode !== 'play' || sceneOn || !world || world.mode !== 'explore' || world.trial) return;
    autoPotAt = now + 250;
    const p = world.player;
    if (!p || p.dead || !p.stats) return;
    if (p.hp < p.stats.maxHp * 0.4 && !(p.potionCd > 0)) applyNow({ type: 'potion' });
    else if ((p.stats.maxMp || 0) > 0 && (p.mp || 0) < p.stats.maxMp * 0.25 && !(p.manaCd > 0)) applyNow({ type: 'manaPotion' });
  }
  const HALL_WORD = { // (2.14.11) said as a Boss Hall boss's room opens, the first time after its road
    lantern: 'Tell her the ships are all in. She\'ll believe it from you.',
    grindstone: 'Don\'t stand in front of the wheel. I mean it.',
    hollowmaw: 'I am singing the going-down song. Listen for it on the way back up.',
    vaelmor: 'Tell him he is relieved. Say it like an order: it is the only kind he hears.',
    sablewing: 'Keep the lantern lit. Whatever she says, keep it lit.',
    hollowcrown: 'Do not bow. Whatever it does, do not bow.',
  };
  let guideEl = null;
  function guideBanner(name) {
    if (name == null) { if (guideEl) guideEl.classList.add('hidden'); return; }
    if (!guideEl) { guideEl = document.createElement('div'); guideEl.id = 'guide-walk'; guideEl.className = 'hidden'; document.body.appendChild(guideEl); }
    const text = `Auto-walking to ${name || 'them'}… <span class="k">Esc</span> stops it`;
    if (guideEl.dataset.t !== text) { guideEl.innerHTML = text; guideEl.dataset.t = text; }
    guideEl.classList.remove('hidden');
  }
  // Esc during a guided walk hands the hero back (and closes nothing else)
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || ((!guideWalk || !guideWalkOn()) && !autoWalk)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (autoWalk) { stopAutoWalk(); return; }
    guideWalk = null; pendingTalk = null; guideBanner(null);
    if (world) world.command({ type: 'stop' });
  }, true);
  const guideWalkOn = () => {
    if (!guideWalk) return false;
    const P = world && world.player;
    const over = guideWalk.point
      ? !P || P.dead || Math.hypot(P.x - guideWalk.x, P.z - guideWalk.z) < 0.9 // (a walk to a place: there)
      : !pendingTalk || pendingTalk.id !== guideWalk.id; // (a walk to someone: the conversation opened, or the walk was given up)
    if (over || mode !== 'play' || performance.now() - guideWalk.at > 25000) { guideWalk = null; guideBanner(null); return false; }
    return true;
  };
  /** (2.14.3) A tutorial's walk to a place (the fishing pool): the same hold on the keys, the same nudge if it sticks. */
  function startGuidePoint(x, z, name) {
    world.command({ type: 'move', x, z });
    guideWalk = { point: true, x, z, name: name || 'the spot', at: performance.now(), lastX: world.player.x, lastZ: world.player.z, still: 0 };
  }
  let frameNo = 0; // counts frames, to check what the mouse is over only every few
  let freeze = 0; // brief hit-stop after a parry
  // Multiplayer: null alone; { role: 'host' | 'client', room, pid, code, ... } in a room.
  let net = null;
  let openingPreview = null; // (1.105) { save, cls } of the hero left while the tester replays the opening
  let leaving = false; // (1.5.1) on the way to the other world: the page may go without asking
  /** (1.5.1) Once the hero's story in Lacuna has begun, the first world is a flashback: before the crack. */
  // (1.7) Lacuna's story is told in this game now (Chapter 2, docs/design/chapter-2-topdown.md): no flashback
  function flashback() {
    return false;
  }
  document.body.classList.toggle('flashback', flashback());
  let acc = 0;
  let last = performance.now();
  let defeatTimer = null;
  let offerAt = 0; // when to show a waiting augment offer
  let autoWaveAt = 0; // (0.62) when to start the next Ring wave by itself (0: not due)
  const hints = {};

  // ---------------------------------------------------------------- saving
  function persist() {
    if (stale) return; // a newer tab of the game is open: it does the saving now
    if (openingPreview) return; // (1.105) the tester's replay of the opening keeps nothing
    if (net && net.role === 'client') return; // the host sends this player's save (see onNetMessage)
    if (world.trial) return; // a Weekly Echo (or a replay of one) never touches the character's save
    if (world.practice) return; // (1.74.23) nor does the Practice Yard
    account.gold = world.player.gold;
    account.tickets = world.player.tickets;
    if (world.player.keep) account.keep = world.player.keep; // (0.80)
    if (world.player.shop) account.shop = cleanShop(world.player.shop); // (1.46)
    if (world.player.stash) account.stash = cleanStash(world.player.stash); // (gear rework, stage 4)
    storeAccount(account);
    save = world.toSave();
    storeSave(save, (world.player && world.player.charKey) || world.cls);
    if (Date.now() - lastBackup > 10 * 60 * 1000) {
      lastBackup = Date.now();
      backupNow('while playing');
    }
  }
  window.claude?.hot?.snapshot?.(() => {
    if (mode !== 'title') persist();
    return { save, account, settings };
  });

  /**
   * Apply a command straight away. Used by menus (gear, town, augment pick),
   * where the fight is not stepping, so a queued command would never run.
   */
  function applyNow(cmd) {
    world.command(cmd);
    world.runCommands();
    drainEvents();
    persist();
    if (mode === 'gear') inventory.render(world);
    else if (mode === 'town') town.render(world);
    else if (mode === 'augment') renderOffer();
    else if (mode === 'talk') renderTalk();
    else if (mode === 'talents') renderTalents();
    hud.setGearBadge(Inventory.upgradeCount(world));
    talentBadge();
  }

  const hud = new Hud(tooltip, (cmd) => world.command(cmd));
  const cine = makeBossCine({ renderer, hud, sfx, settings }); // (1.83)
  // (1.73) The opening (ui/opening.js, sim/opening.js): a brand-new player's first few minutes, one thing at a time.
  // It plays in a world of this browser's whatever comes next; online, the server is then asked for what it gave.
  let openingNext = null; // 'offline', or what to do next (go online)
  const opening = createOpening({
    world: () => world,
    mode: () => mode,
    keys: () => ({ q: (skillKeys(settings.skillKeys).q || 'Q'), potion: '1', parry: 'Space' }),
    setLead: (pt) => { renderer.petLead = pt; },
    send: (cmd) => world.command(cmd),
    online: () => openingNext !== 'offline',
    loading: () => loading.open, // (1.74.29) its lines wait behind the loading screen
    onDone: ({ name }) => {
      document.body.classList.remove('op-on');
      if (openingPreview) return endPreview(); // (1.105) the tester's replay: back to the hero left, nothing kept
      // the yard itself again (safe, and healing). (1.103.1) The built map, with the opening's two marks taken off: it was
      // swapped for the map's bare description, which has no obstacles, and the minimap threw an error every frame until
      // the next world was made (after the opening, online)
      if (world.map && world.map.opening) world.map = { ...world.map, safe: true, opening: false };
      world.command({ type: 'opening', name });
      settings.openingSeen = true;
      settings.wrenCall = true; // (14 Dec) once in Haven: someone calls out, and Wren's scene (wrenCall)
      lastTutEnd = performance.now(); // (2.6.3) the next lesson waits a while
      const next = openingNext;
      openingNext = null;
      if (next === 'offline' || !next) { storeSettings(settings); hintOnce('explore', 'Haven is safe and heals you. Stand in the blue portal to travel to the Greenwood Trail.', 10); sizesTip(); return; }
      settings.openingGrant = { name }; // given again by the server, once there (joinWith)
      storeSettings(settings);
      persist();
      next();
    },
  });
  // (2.4) Guided tutorials (ui/tutor.js; what each shows: ui/tutorials.js). Seen ones are kept in this browser and, by
  // each character's save, for the account (the server's summary of its characters: renderAccount).
  // (19 Dec) The very first makeWorld calls tutMark for returning players.
  // Both helpers must be available before the tutorial UI is constructed.
  // (2.12.0) a Test Realm hero's account has its own (a new player's: every tutorial comes as it would)
  function tutSeenSet() { return new Set((realmOn ? (realmLoad() || {}).tutSeen : settings.tutSeen) || []); }
  function tutMark(ids) {
    const all = tutSeenSet(), n = all.size;
    for (const id of ids || []) if (typeof id === 'string' && /^[a-z0-9]{1,24}$/.test(id)) all.add(id);
    if (all.size !== n && realmOn) realmKeep({ tutSeen: [...all].slice(-64) });
    else if (all.size !== n) { settings.tutSeen = [...all].slice(-64); storeSettings(settings); }
  }
  // (2.15.0) Divine Providence: a tutorial (not a replay, not one that walks you itself) starting out in the world
  // lights the ground, strikes the enemies near you from it, and holds you still (and safe) while you read (sim
  // World.providence). It ends with the tutorial (or when it is held, waiting on its window).
  let provTimer = null, provId = null, provHoldNow = true;
  function provStart(id, r) {
    if (!world || !world.player || world.mode !== 'explore' || r.replay || (TUTORIALS[id] && TUTORIALS[id].guard)) return; // (2.15.4) in town too: held still to read (no light there)
    if ((world.player.tut || []).includes(id)) return;
    provId = id;
    world.command({ type: 'providence', id });
    clearInterval(provTimer);
    provTimer = setInterval(() => { if (world && tutor.active === provId) world.command({ type: 'providence', id: provId, hold: provHoldNow }); else provStop(); }, 20000);
  }
  function provStop() {
    clearInterval(provTimer); provTimer = null;
    if (provId && world) world.command({ type: 'providence', on: false });
    provId = null;
  }
  /** (2.15.0) A tutorial that came during a boss fight: a card to start it when the player chooses. */
  const bossHeld = [];
  function holdForBoss(id) {
    if (!bossHeld.includes(id)) bossHeld.push(id);
    let el = $('tut-bosshold');
    if (!el) {
      el = document.createElement('div'); el.id = 'tut-bosshold'; document.body.appendChild(el);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const tid = b.dataset.tstart || b.dataset.tlater;
        const i = bossHeld.indexOf(tid); if (i >= 0) bossHeld.splice(i, 1);
        if (b.dataset.tstart) later(50, () => teach(tid, false, true)); // the player chose: now, boss or no
        drawBossHeld();
      });
    }
    drawBossHeld();
  }
  function drawBossHeld() {
    const el = $('tut-bosshold'); if (!el) return;
    el.classList.toggle('hidden', !bossHeld.length);
    el.innerHTML = bossHeld.filter((id) => TUTORIALS[id]).map((id) => `<div class="tb-row"><span>Tutorial ready: <b>${esc(TUTORIALS[id].name)}</b>. It waits for you.</span><button type="button" class="primary" data-tstart="${id}">Start</button></div>`).join('');
  }
  const tutor = createTutor({
    onStart: (id, r) => { provStart(id, r); document.body.classList.add('tut-on'); }, // (2.15.0) and the hints and toasts hush while it plays
    onStop: () => { provStop(); document.body.classList.remove('tut-on'); },
    onStep: (id, S, reread) => { provHoldNow = reread || !(S.until || S.click); if (provId === id && world) world.command({ type: 'providence', id, hold: provHoldNow }); }, // (2.15.4)
    seen: (id) => tutSeenSet().has(id),
    markSeen: (id) => { tutMark([id]); if (world && world.player && !(world.player.tut || []).includes(id)) world.command({ type: 'tutSeen', id }); },
    skipSeen: () => settings.tutSkipSeen !== false,
    // (2.15.4) a step's page: the window open (and its open tab), to go back to with Back. `page` given: that window
    where: (page) => {
      const m = page || mode;
      const win = document.querySelector(`[data-mode="${m}"]:not(.hidden)`) || document.getElementById(m);
      const tab = win && win.querySelector('[role="tab"][aria-selected="true"], .tab.on, .tab.active');
      return { mode: m, tab: tab && tab.id ? '#' + tab.id : tab && tab.dataset && Object.keys(tab.dataset).length ? `[data-${Object.keys(tab.dataset)[0].replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${tab.dataset[Object.keys(tab.dataset)[0]]}"]` : null };
    },
    goTo: (pg) => {
      if (!pg || !pg.mode) return;
      if (pg.mode !== mode && !MENU_SCREENS.has(pg.mode) && pg.mode !== 'pause') setMode(pg.mode);
      if (pg.tab) setTimeout(() => { const t = document.querySelector(pg.tab); if (t && !t.disabled && t.getAttribute('aria-selected') !== 'true') t.click(); }, 0);
    },
    paused: () => loading.open || MENU_SCREENS.has(mode) || mode === 'pause' || sceneOn || opening.active || !!(document.getElementById('job-card-pop') && !document.getElementById('job-card-pop').classList.contains('hidden')), // (2.6.3) a job's card first
  });
  /** (2.4) A system's own quest: taking it starts that system's guide. */
  const QUEST_TEACHES = { anvil: 'anvil', angler: 'fishing', expedition: 'expedition' }; // (2.6.2) and the Expedition's
  /** Play tutorial `id` (ui/tutorials.js), if not seen (or `force`). */
  // (2.6.3) the Tutorials page's Replay: a window's tour plays the next time its window opens (tutReplay); the time the
  // last tutorial ended keeps the first minutes' lessons apart (lessonTick)
  const tutReplay = new Set();
  let lastTutEnd = 0;
  function teach(id, force = false, now = false) {
    const T = TUTORIALS[id];
    if (!T || !world || !world.player) return false;
    if (tutReplay.has(id)) { tutReplay.delete(id); force = true; }
    if (!force && T.was && tutSeenSet().has(T.was) && settings.tutSkipSeen !== false) return false; // (2.15.4) seen as part of the old two-in-one
    const steps = T.steps({ settings: () => settings, world: () => world, $, mode: () => mode, talking: () => (mode === 'talk' ? talkTo : null), keys: () => skillKeys(settings.skillKeys), walkTalk: (npc) => { const go = (n) => { if (!world || tutor.active !== id) return; const o = mode === 'play' && world.interactables().find((x) => x.id === npc); if (o) startGuideWalk(o); else if (n < 600) setTimeout(() => go(n + 1), 250); }; go(0); } /* (2.12.2) walk there and talk on arrival; (2.14.0) a guided walk: the keys wait */, send: (c) => { const go = (n) => { if (!world || tutor.active !== id) return; if (mode === 'play') { if (c.type === 'move' && c.x != null) startGuidePoint(c.x, c.z, c.to); else world.command(c); } else if (n < 600) setTimeout(() => go(n + 1), 250); }; go(0); } }); /* (2.14.3) a tutorial's walk to a place holds the keys too */ // (2.4.2) once the window it started from is closed
    // (2.4.2) a tutorial that guards: the "in a tutorial" status on (asked again while it plays), off when it ends
    let guardTimer = null;
    const guardOff = () => { clearInterval(guardTimer); guardTimer = null; document.body.classList.remove('tut-guard'); if (world) world.command({ type: 'tutorGuard', on: false }); };
    // (2.15.0) Ko Ko: "If in a boss fight, the tutorial can be on hold until the player chooses to start"
    if (!force && !now && world.bossFightNear && world.bossFightNear() && !tutor.active) { holdForBoss(id); return true; }
    const played = tutor.play(id, steps, { name: T.name, where: T.where, force, preempt: Object.values(QUEST_TEACHES).includes(id) || id === 'jobadv', soft: !!T.soft, onEnd: () => { lastTutEnd = performance.now(); if (T.guard) guardOff(); } });
    if (played && T.guard) {
      const ask = () => { if (tutor.active === id && world) world.command({ type: 'tutorGuard', on: true }); else guardOff(); };
      ask();
      guardTimer = setInterval(ask, 30000);
      document.body.classList.add('tut-guard');
    }
    return played;
  }
  /**
   * (2.6.3) The Tutorials page. Ko Ko: "Players should have a page to revisit all the tutorial mechanics (also should have
   * its own tutorial)". Every tutorial, ticked when seen, with Replay. From Help (?), and the pause menu's Help.
   */
  // (2.15.0) and every other tutorial after these (Ko Ko: "make an option to revisit all tutorials"): none left off
  const TUT_ORDER = ['quests', 'stats', 'gear', 'skills', 'jobadv', 'kin', 'autopot', 'combo', 'brush', 'fishing', 'anvil', 'cubes', 'flames', 'links', 'sigils', 'hyper', 'expedition', 'cashshop'];
  for (const id of Object.keys(TUTORIALS)) if (!TUT_ORDER.includes(id) && id !== 'tutpage') TUT_ORDER.push(id);
  function openTutorials() {
    const seen = tutSeenSet();
    const box = miniPop('tut-pop', 'Tutorials', (body) => {
      body.innerHTML = `<p class="setting-desc">Every tutorial in the game. Ticked: seen. Replay plays one again.</p><div class="tp-list">${TUT_ORDER.filter((id) => TUTORIALS[id]).map((id) => { const T = TUTORIALS[id]; return `<div class="tp-row${seen.has(id) ? ' seen' : ''}"><i aria-hidden="true">${seen.has(id) ? '✓' : ''}</i><div><b>${esc(T.name)}</b><span>${esc(T.about || '')}${T.where ? ` <em>(${esc(T.where)})</em>` : ''}</span></div><button type="button" class="tiny" data-tut="${id}">Replay</button></div>`; }).join('')}</div>`;
      for (const b of body.querySelectorAll('[data-tut]')) b.addEventListener('click', () => {
        const id = b.dataset.tut, T = TUTORIALS[id];
        $('tut-pop').classList.add('hidden');
        sfx.ui();
        if (T.where) { tutReplay.add(id); hud.feedText(`${T.name}: open ${T.where}, and its tour plays.`); return; }
        if (mode !== 'play' && !MENU_SCREENS.has(mode)) setMode('play');
        later(250, () => teach(id, true));
      });
    });
    void box;
    later(150, () => teach('tutpage'));
  }
  /**
   * (2.6.3) The first minutes' lessons (ui/tutorials.js quests, stats, skills), each when it is first needed. Ko Ko: "part
   * by part tutorial quests for every mechanic, not too close to each other to prevent overwhelming". The first quest's
   * comes as you are offered it; the others wait for a calm moment (out of a fight, in no window, no scene) at least a
   * minute after the last tutorial, or the opening, ended.
   */
  let lessonAt = 0;
  // (as the opening: the automated playtests test the game behind the lessons, so they wait unless the address asks, ?lessons)
  const lessonsOn = !(typeof navigator !== 'undefined' && navigator.webdriver && !/[?&]lessons\b/.test(location.search));
  /**
   * (2.6.9) Nudges (ui/nudge.js). Ko Ko, 19 Dec 2026: "help new players get stronger more with more pop up tutorial (like
   * the glowing borders around where to click etc)". Each is a glow on the thing to click and one line: better gear in the
   * bag (the Inventory button, then Equip every upgrade inside), skill points to spend (Skills, then Auto Assign), and a
   * potion when health runs low in a fight. Each shows a few times (this browser counts), never over a tutorial, a scene
   * or a window it is not about; a new one waits for a calm moment; × puts one away for good.
   */
  let nudgeAt = 0, nudgeQuiet = 0;
  const NUDGE_MAX = { upgrade: 6, equipnow: 6, skills: 6, autoassign: 4, potion: 3, stats: 6, apauto: 4 };
  const nudgeCount = (id) => (settings.nudges && settings.nudges[id]) || 0;
  const nudgeMark = (id, n) => { settings.nudges = settings.nudges || {}; settings.nudges[id] = n; storeSettings(settings); };
  function nudgeTick() {
    const now = performance.now();
    if (now < nudgeAt) return;
    nudgeAt = now + 400;
    const showing = nudgeShowing();
    if (!CONFIG.SYSTEM_TUTORIALS || !lessonsOn || !world || !world.player || world.mode !== 'explore' || world.trial || world.practice || tutor.active || opening.active || sceneOn || (loading && loading.open) || openingPreview || world.player.dead) { if (showing) clearNudge(); return; }
    const p = world.player;
    const playing = mode === 'play' && !document.querySelector('section[data-esc]:not(.hidden)'); // (2.6.10) not over a full page (the Trophy Wall, the Roost)
    const may = (id) => nudgeCount(id) < NUDGE_MAX[id] || showing === id;
    const calm = () => showing || (now > nudgeQuiet && now - lastTutEnd > 15000 && !world.enemies.some((e) => !e.dead && !e.ally && Math.hypot(e.x - p.x, e.z - p.z) < 9));
    const ups = Inventory.upgradeCount(world);
    const pts = world.tree && world.tree() ? world.treePoints() : world.talentPoints();
    let want = null;
    if (document.querySelector('.mini-pop:not(.hidden)')) { if (showing) clearNudge(); return; } // (2.8.0) never over a pop-up (Evolutions, Link Skills)
    if (playing && p.hp < p.stats.maxHp * 0.35 && p.potionCd <= 0 && HP_SIZES.some((id) => useCount(p, id) > 0) && may('potion')) want = ['potion', document.querySelector('#ability-bar .slot[data-slot="potion"], .slot[data-slot="potion"]'), 'Low on health: press <kbd>1</kbd> to drink a potion'];
    else if (mode === 'gear' && ups > 0 && may('equipnow')) want = ['equipnow', $('btn-equip-all'), 'Put on every better piece in one click (or click a piece with a green arrow)'];
    else if (mode === 'talents' && p.ap && p.ap.free > 0 && may('apauto') && document.querySelector('.st-auto:not([disabled])')) want = ['apauto', document.querySelector('.st-auto:not([disabled])'), '<b>Auto Assign</b> places your stat points where your class needs them'];
    else if (mode === 'talents' && pts > 0 && may('autoassign') && document.querySelector('.ms-auto:not([disabled])')) want = ['autoassign', document.querySelector('.ms-auto:not([disabled])'), '<b>Auto Assign</b> spends your skill points for you'];
    else if (playing && ups > 0 && may('upgrade') && calm()) want = ['upgrade', $('btn-gear'), 'Better gear in your bag: open Inventory <kbd>Tab</kbd>'];
    else if (playing && pts > 0 && (p.job1 || p.level >= 10) && may('skills') && calm()) want = ['skills', $('btn-talents'), 'Skill points to spend: open Skills <kbd>L</kbd>'];
    else if (playing && p.ap && p.ap.free >= 5 && may('stats') && calm()) want = ['stats', $('btn-talents'), `${p.ap.free} stat points to place: open Skills <kbd>L</kbd>`]; // (a level's worth or more)
    if (!want || !want[1] || !want[1].offsetParent) { if (showing) { clearNudge(); nudgeQuiet = now + 20000; } return; }
    const [id, el, text] = want;
    if (showing === id) { nudgeFollow(); return; }
    if (nudge(id, el, text, (how) => { nudgeQuiet = performance.now() + 20000; if (how === 'closed') nudgeMark(id, 99); })) nudgeMark(id, nudgeCount(id) + 1);
  }
  function lessonTick() {
    const now = performance.now();
    if (now < lessonAt || !CONFIG.SYSTEM_TUTORIALS || !lessonsOn) return;
    lessonAt = now + 500;
    if (!world || !world.player || world.mode !== 'explore' || world.trial || tutor.active || opening.active || sceneOn || (loading && loading.open) || openingPreview) return;
    const p = world.player;
    if (mode === 'talk' && !Object.keys(p.quests || {}).length && [...document.querySelectorAll('#talk-quests button')].some((b) => /accept/i.test(b.textContent) && !b.disabled)) { teach('quests'); return; }
    if (mode !== 'play' || settings.wrenCall || ($('job-card-pop') && !$('job-card-pop').classList.contains('hidden')) || now - lastTutEnd < 60000 || p.dead || p.hp < p.stats.maxHp * 0.6) return;
    if (world.enemies.some((e) => !e.dead && !e.ally && Math.hypot(e.x - p.x, e.z - p.z) < 11)) return; // (a calm moment: nothing close)
    const tutSeen = tutSeenSet();
    if (p.level >= 2 && p.ap && p.ap.free > 0 && !tutSeen.has('stats')) { teach('stats'); return; }
    const pts = world.tree && world.tree() ? world.treePoints() : world.talentPoints();
    if (p.job1 && pts > 0 && !tutSeen.has('skills')) { teach('skills'); return; }
    if (p.level >= 2 && !tutSeen.has('gear') && Inventory.upgradeCount(world) > 0) { teach('gear'); return; }
  }
  /** A brand-new player: the opening first, then `next` ('offline' goes on in the same world). */
  function startOpening(next) {
    openingNext = next;
    // (15 Dec) a character just made (its path and name) plays the opening; otherwise a fresh hero, as before
    const made = loadSave(charKey());
    save = made && made.made && (made.level || 1) <= 1 ? made : null;
    world = makeWorld({ save, mode: 'explore' });
    openingWorld(world);
    renderer.setMap(world.map);
    resetViews();
    sfx.unlock();
    setMode('play');
    document.body.classList.add('op-on'); // (the usual tips wait: the opening's own are on screen)
    opening.start();
  }
  // (16 Dec) Ko Ko: "when i try to log into my lv 118 archer, i start at the tutorial at lv 1": the opening looked only at
  // the heroes saved in this browser, and an account's heroes live on the server. Its characters count too: an account
  // with any hero past level 1 never gets the opening (and this browser remembers that it has been seen)
  const openingNow = () => {
    const online = charsNext === 'online' && Online.signedIn(Online.baseOf(DEFAULT_SERVER)) ? onlineChars() : [];
    if (online.some((c) => (c.level || 1) > 1)) {
      if (!settings.openingSeen) { settings.openingSeen = true; storeSettings(settings); }
      return false;
    }
    return openingDue(settings, listSaveKeys().map((k) => loadSave(k)));
  };
  // (1.105) The tester's tools (ui/tester.js): F8, offline only.
  function endPreview() {
    const back = openingPreview;
    openingPreview = null;
    if (opening.active && opening.cancel) opening.cancel();
    document.body.classList.remove('op-on');
    renderer.petLead = null;
    if (!back) return;
    save = back.save;
    settings.cls = back.cls;
    startExplore(true);
    hud.feedText('The opening is over: back with your hero. Nothing of it was kept.');
  }
  const testerAllowed = () => !net && mode === 'play' && world && world.mode === 'explore' && !world.trial && !world.practice && !world.party && !opening.active && !openingPreview;
  const tester = createTester({
    world: () => world,
    allowed: testerAllowed,
    persist: () => persist(),
    account: () => account,
    toast: (t) => hud.feedText(t),
    restart: ({ save: s2, cls, account: a2 }) => {
      if (a2 && typeof a2 === 'object') { Object.assign(account, a2); storeAccount(account); }
      settings.cls = cls;
      storeSettings(settings);
      save = s2;
      storeSave(save, cls);
      startExplore(true);
    },
    previewOpening: () => {
      if (!testerAllowed()) return;
      persist();
      openingPreview = { save: world.toSave(), cls: world.cls };
      startOpening('offline');
    },
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'F8' || e.repeat) return;
    if (openingPreview) { e.preventDefault(); endPreview(); return; } // F8 in the replay: leave it
    if (!testerAllowed()) { if (mode === 'play' && net) hud.feedText('The tester tools are for offline play only.'); return; }
    e.preventDefault();
    tester.toggle();
  });
  if (!Array.isArray(settings.keepRarities)) settings.keepRarities = [6]; // Immortal items are safe from bulk scrapping unless you say so
  let trade = null; // the trade window's latest state (from 'trade' events), while one is open
  const inParty = () => !!(world.party || (net && net.role === 'client'));
  /**
   * (1.13.8) Sends from the Inventory, with a check before Immortals are lost: scrapping them (Shift-click, Scrap all)
   * asks first, its button armed only after a moment so a fast double-click can't go through, with a way to feed them
   * to an Eternal instead and a box to stop asking. Feeding the bag's Immortals asks too.
   */
  const invSend = (cmd) => {
    const p = world.player;
    const ask = settings.askImmortalScrap !== false;
    const trading = trade && trade.state === 'open' ? new Set(trade.mine.ids) : new Set();
    let n = 0;
    if (cmd.type === 'discard') { const it = p.bag[cmd.index]; if (it && it.rarity === 6 && !it.locked) n = 1; }
    else if (cmd.type === 'scrap') {
      const kept = new Set(cmd.keep || []);
      n = p.bag.filter((it) => it && it.rarity === 6 && !it.locked && !kept.has(6) && !trading.has(it.id) && itemScore(it) <= itemScore(p.equipped[it.slot])).length;
    }
    if (cmd.type === 'feedBag') {
      return confirmModal({ title: `Feed ${cmd.n} Immortal${cmd.n === 1 ? '' : 's'}?`, html: `<p>The unlocked Immortals in your gear box go to your Eternal gear${cmd.to && cmd.to !== 'low' ? `, your ${SLOT_NAMES[cmd.to]} first` : ''}, each to the lowest-level piece that isn't full. Any left when every piece is full stay in the box.</p>`, ok: 'Feed them', arm: 900, onOk: () => applyNow({ type: 'feedBag', to: cmd.to }) });
    }
    if (n > 0 && ask) {
      const owned = SLOTS.some((s) => world.eternalAt && world.eternalAt(s));
      return confirmModal({
        title: n === 1 ? 'Scrap an Immortal?' : `Scrap ${n} Immortals?`,
        html: `<p>${n === 1 ? 'This is an <b>Immortal</b> piece.' : `This scraps <b>${n} Immortal pieces</b>.`} Scrapping can't be undone.${owned ? ' Fed to your Eternal gear instead, they would level it up (the Eternal tab).' : ''}</p><label class="cm-check"><input type="checkbox" id="cm-noask"> Don't ask me again (you can turn this back on beside Never scrap)</label>`,
        ok: n === 1 ? 'Scrap it' : `Scrap all ${n}`, arm: 1000, okClass: owned ? 'ghost danger' : 'primary',
        extra: owned ? { label: 'Feed them instead', run: () => applyNow({ type: 'feedBag', to: p.eternalAuto || 'low' }) } : null,
        onOk: () => {
          if ($('cm-noask') && $('cm-noask').checked) { settings.askImmortalScrap = false; storeSettings(settings); }
          applyNow(cmd);
        },
      });
    }
    applyNow(cmd);
  };
  const inventory = new Inventory(tooltip, invSend, {
    get: () => settings.keepRarities,
    set: (list) => {
      settings.keepRarities = list;
      storeSettings(settings);
    },
  }, {
    offered: () => (trade && trade.state === 'open' ? new Set(trade.mine.ids) : null),
    toggle: (id) => {
      const it = world.player.bag.find((x) => x.id === id);
      if (it && it.gift) return hud.feedText('A gift stays with you: it cannot be passed on.');
      const ids = new Set(trade.mine.ids);
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      applyNow({ type: 'tradeSet', items: [...ids], gold: Number($('trade-gold').value) || 0 });
    },
    party: () => inParty(),
  });
  // (1.10) Cosmetics: try a look on, and frame the hero while the tab is open
  let closeWardrobe;
  inventory.cosUi.customize = () => {
    if (world.trial || !useCount(world.player, 'appearanceVoucher')) return;
    inventory.cosUi.tryOn(null);
    closeWardrobe = openWardrobe(charStage, world.cls, world.player, value => {
      applyNow({ type: 'appearance', value });
      inventory.cosUi.redraw();
    });
  };
  inventory.onTryOn = (kind, id) => { if (renderer) renderer.tryOn = kind ? { kind, id, until: Infinity } : null; }; // (1.12.10) until you leave the Cosmetics tab
  let tutorialPotOpen = false;
  inventory.onTab = (tab) => {
    if (renderer) renderer.frameHero = tab === 'cosmetics' || !!(world && world.player && world.player.keepWalk && world.map && world.map.id === 'wishkeep');
    const open = mode === 'gear' && tab === 'potential';
    if (CONFIG.SYSTEM_TUTORIALS && open && !tutorialPotOpen) setTimeout(() => { if (mode === 'gear' && inventory.tab === 'potential') teach('cubes'); }, 0);
    tutorialPotOpen = open;
  };
  inventory.onFlames = () => { if (CONFIG.SYSTEM_TUTORIALS && mode === 'gear') teach('flames'); };

  /** The trade part of the gear drawer: who you can trade with, and the open trade. */
  function renderTrade() {
    const allies = inParty() && world.mode === 'explore' ? world.allies() : [];
    const pt = $('party-trade');
    pt.classList.toggle('hidden', !allies.length || !!trade);
    if (allies.length && !trade) {
      pt.innerHTML = '<span>Trade with</span>';
      for (const a of allies) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ghost tiny';
        b.textContent = a.name;
        b.addEventListener('click', () => applyNow({ type: 'tradeAsk', to: a.pid }));
        pt.appendChild(b);
      }
    }
    $('inv-help').textContent = trade && trade.state === 'open'
      ? 'Click items in your bag to add them to your offer (or take them out). Both of you must press Accept; any change un-readies both.'
      : inParty()
        ? 'Click an item to equip it. Double-click a piece you are wearing to take it off. Shift-click to scrap it. Ctrl-click to drop it on the ground for a friend. A green arrow marks an upgrade.'
        : 'Click an item to equip it. Double-click a piece you are wearing to take it off. Shift-click to break it down into scrap for the blacksmith. A green arrow marks an upgrade. The fight is paused while this is open.';
    const panel = $('trade-panel');
    panel.classList.toggle('hidden', !trade || trade.state !== 'open');
    if (!trade || trade.state !== 'open') return;
    $('trade-title').textContent = `Trading with ${trade.with}`;
    $('trade-their-label').textContent = `${trade.with}'s offer`;
    const fill = (el, items) => {
      el.innerHTML = '';
      if (!items.length) el.innerHTML = '<span class="empty-note">Nothing yet</span>';
      for (const it of items) el.appendChild(itemCell(tooltip, it, { compareTo: world.player.equipped[it.slot] }));
    };
    fill($('trade-mine'), trade.mine.items);
    fill($('trade-theirs'), trade.theirs.items);
    const g = $('trade-gold');
    if (document.activeElement !== g) g.value = trade.mine.gold;
    g.max = world.player.gold;
    $('trade-their-gold').textContent = trade.theirs.gold ? `+ ${trade.theirs.gold.toLocaleString()} gold` : '';
    $('trade-mine').parentElement.classList.toggle('ok', trade.mine.ok);
    $('trade-theirs').parentElement.classList.toggle('ok', trade.theirs.ok);
    $('trade-status').textContent = trade.mine.ok && trade.theirs.ok ? 'Swapping…' : trade.mine.ok ? `Waiting for ${trade.with} to accept.` : trade.theirs.ok ? `${trade.with} has accepted. Accept to swap.` : 'Neither of you has accepted yet.';
    $('btn-trade-ok').disabled = trade.mine.ok;
  }
  $('trade-gold').addEventListener('change', () => trade && applyNow({ type: 'tradeSet', items: trade.mine.ids, gold: Number($('trade-gold').value) || 0 }));
  $('btn-trade-ok').addEventListener('click', () => applyNow({ type: 'tradeOk' }));
  $('btn-trade-cancel').addEventListener('click', () => applyNow({ type: 'tradeCancel' }));
  $('btn-trade-yes').addEventListener('click', () => {
    $('trade-ask').classList.add('hidden');
    applyNow({ type: 'tradeAnswer', yes: true });
  });
  $('btn-trade-no').addEventListener('click', () => {
    $('trade-ask').classList.add('hidden');
    applyNow({ type: 'tradeAnswer', yes: false });
  });
  // (0.59) What the Echo Ring's spoils are, kept with the settings
  const ringFocus = () => (settings.ringFocus && RING_FOCUS[settings.ringFocus.kind] ? settings.ringFocus : { kind: 'gold', slot: 'weapon' });
  const town = new Town(tooltip, (cmd) => (cmd.type === 'scrap' ? invSend({ ...cmd, keep: settings.keepRarities }) : applyNow(cmd)), (startWave) => startRun(save, startWave), {
    get: ringFocus,
    set: (f) => {
      settings.ringFocus = f;
      storeSettings(settings);
    },
  });

  /**
   * (0.72.1) Whether to show this damage number (the Damage numbers setting). "Fewer in boss fights":
   * while a boss is fighting you, no damage over time and no hit smaller than a fifth of your biggest
   * lately, so the boss's own warnings stay readable.
   */
  let bigHit = 0;
  function showNumber(ev) {
    const how = settings.dmgNumbers || 'fewer';
    if (how === 'off') return false;
    if (how === 'crits') return !!ev.crit && !ev.dot;
    if (ev.burn != null && !ev.ally) return true; // (1.23) your burns always show: they are most of a Pyromancer's damage on a boss
    bigHit = Math.max(ev.amount || 0, bigHit * 0.995);
    if (how === 'all' || !fightNow()) return true;
    if (ev.dot) return false;
    return ev.crit || (ev.amount || 0) >= bigHit * 0.2;
  }

  /** (0.72) A damage number short enough to read at a glance: 9,400 / 125K / 13.7M / 2.1B. */
  function shortNum(n) {
    n = Math.round(Number(n) || 0);
    const a = Math.abs(n);
    if (a < 1e5) return n.toLocaleString('en-US');
    if (a < 1e6) return Math.round(n / 1e3) + 'K';
    if (a < 1e9) return (n / 1e6).toFixed(a < 1e7 ? 2 : 1) + 'M';
    return (n / 1e9).toFixed(a < 1e10 ? 2 : 1) + 'B';
  }

  /**
   * (1.36.1) The opening page's music is a recording (Ko Ko: "sounds a little buggy and not pleasant" of the old
   * tune); (1.37) and so is the music everywhere else (music/recorded.js: "Game music throughout the game should
   * follow this quality ... the current code generated music is not good enough"). It loops, fades from piece to
   * piece, follows the music volume and the mute, and waits for the first click as every browser makes sound do.
   * A song with no recording, or whose file does not load, is played on sampled notes as before.
   */
  const recorded = makeRecorded({ level: () => (settings.muted ? 0 : Math.min(1, (settings.musicVolume ?? 0.25) * 3.2)) }); // (2.4.1) 3 dB louder at the same setting (it was 2.2): the music sat under the clicks
  /** Play the recording for song `id` (true), or say there is none to play (false: the sampled tune plays). */
  function playRecorded(id, fight = false) {
    const file = id == null ? null : id === 'title' ? 'first-snow' : (fight && RECORDED_FIGHT[id]) || RECORDED[id]; // (2.3.1) Ko Ko: "Music may be too intense to fit the main page": First Snow, not Chronicle
    if (!file || recorded.state(file) === 'bad') { recorded.play(null); return false; }
    recorded.play(file);
    return true;
  }

  // (2.14.0) which bed of sound each kind of place has (assets/sfx/amb_*.mp3, CC0: TinyWorlds, JaggedStone)
  // (2.14.15) and the sea on the coasts and lakes, wind on the heights, the ice and the sands (CC0: jasinski, IgnasD)
  const AMBIENCE = { forest: 'forest', meadow: 'forest', amber: 'forest', swamp: 'forest', veil: 'forest',
    town: 'forest', fungal: 'cave', mine: 'cave', deepash: 'cave', drowned: 'cave', rootdeep: 'cave', choir: 'cave', quiet: 'cave', pale: 'cave', seam: 'cave', keep: 'cave',
    coast: 'sea', mirror: 'sea', gilded: 'sea',
    storm: 'rain', // (2.14.22) the storm maps' rain heard as well as seen
    terrace: 'wind', bone: 'wind', frost: 'wind', desert: 'wind', glass: 'wind', ash: 'wind', volcano: 'wind', caelum: 'wind', astral: 'wind' };
  /** Pick the music for where the player is right now. */
  function tune() {
    // (2.5.3) Ko Ko: "music starts changing even though the loading has not completed": the song playing stays until the
    // loading screen lifts (musicMood calls this twice a second, so the new one starts within half a second of it)
    if (loading.open && !MENU_SCREENS.has(mode)) return;
    let id, fight = false;
    if (MENU_SCREENS.has(mode)) id = 'title'; // (2.3.1) every menu screen, the same calm piece
    else if (mode === 'defeat') id = null;
    else if (mode === 'town' || (mode === 'gear' && gearReturn === 'town')) id = 'haven';
    else if (world.mode === 'explore') {
      const guardian = world.rift && world.rift.state === 'guardian' ? world.enemies.find((e) => e.riftGuardian) : null;
      const foe = fightNow(); // (0.72) a boss fight on the map has its own theme
      fight = !!(guardian || foe);
      id = guardian ? BOSS_SONG[guardian.type] : (foe && fightSong(foe.def, foe.type)) || MAP_ID_SONG[world.map.id] || world.map.song || MAP_SONG[world.map.theme]; // a rift's guardian brings its own theme; a map may have its own song
      if (foe && !guardian && !fightSong(foe.def, foe.type)) id = 'l_fight'; // (1.37) every boss fight has fight music, not the map's
    }
    else if (world.wave.phase === 'active' && world.wave.n % CONFIG.BOSS_EVERY === 0) { id = BOSS_SONG[BOSSES[(world.wave.n / CONFIG.BOSS_EVERY - 1) % BOSSES.length]]; fight = true; } // each boss brings its own theme
    else id = world.ring ? 'ring' : 'arena'; // (0.72) the Echo Ring has its own
    // (2.14.0) under the music, the place itself: birds and leaves in the woods, wind and drips underground
    sfx.ambience(MENU_SCREENS.has(mode) || mode === 'defeat' || world.mode !== 'explore' || fight ? null : AMBIENCE[world.map.theme] || null, world.map && world.map.theme === 'town' ? 0.55 : 1); // (2.14.10) a town's birds, softer
    if (playRecorded(id, fight)) return music.play(null); // (1.37) the recording plays; the sampled tune rests
    music.play(id === 'title' ? 'haven' : id);
  }

  /** (0.72) The boss you are fighting right now (awake, and within 30 m), if any. */
  function fightNow() {
    const p = world.player;
    if (!p) return null;
    return world.enemies.find((e) => e.def.boss && !e.dead && e.aggro && Math.hypot(e.x - p.x, e.z - p.z) < 30) || null;
  }

  /** (0.72) Twice a second: the right song, how hard it pushes, and whether a menu is over it. */
  function musicMood() {
    music.setDucked(!['play', 'title', 'defeat'].includes(mode) && !MENU_SCREENS.has(mode));
    recorded.duck(!['play', 'title', 'defeat', 'town'].includes(mode) && !MENU_SCREENS.has(mode));
    if (mode !== 'play') {
      music.setIntensity(mode === 'town' || mode === 'title' ? 0.15 : 0.4);
      tune(); // (1.36.1) the opening page's recording starts when it has loaded (and stops when you leave)
      return;
    }
    tune();
    const p = world.player;
    if (!p) return;
    if (fightNow()) return music.setIntensity(1);
    let near = 0;
    for (const e of world.enemies) if (!e.dead && e.aggro && Math.hypot(e.x - p.x, e.z - p.z) < 16) near++;
    music.setIntensity(world.map && world.map.id === 'town' ? 0.15 : Math.min(1, 0.3 + 0.12 * near));
  }

  // ----------------------------------------------------------------- modes
  const TRAIL_TRY = new Set(['eform', 'rankTrail']); // (1.74.33) the cosmetics you only see moving
  function setMode(next) {
    if (closeWardrobe && document.querySelector('.wardrobe')) closeWardrobe();
    if (next !== mode) rebirthSure = false; // (0.66) closing the panel takes the "Are you sure?" back
    if (next !== 'gear' && renderer && renderer.tryOn) {
      // (1.74.33) Ko Ko: "trails can't have a try on button as they need to exit to test the trail, which would be impossible
      // as it removes the try on". A trail tried on goes on for 20 seconds after the window closes, to walk about in;
      // anything else still ends with the window.
      const t = renderer.tryOn;
      if (TRAIL_TRY.has(t.kind) && next === 'play' && t.until === Infinity) { t.until = performance.now() + 20000; inventory.trying = null; hud.hint('Trying on a trail for 20 seconds: walk about to see it. (Only you see it.)', 6); }
      else if (!(TRAIL_TRY.has(t.kind) && t.until !== Infinity)) { renderer.tryOn = null; inventory.trying = null; }
    } // (1.12.10) a try-on lasts while the Gear window is open
    // (1.103.1) the opening, left for the title: it is over (and starts again next time)
    if (next === 'title' && opening.active) { opening.cancel(); openingNext = null; document.body.classList.remove('op-on'); renderer.petLead = null; }
    if (realmOn && MENU_SCREENS.has(next)) leaveRealm(); // (2.12.0) out of the Test Realm, whichever way the menus are reached
    if (next === 'title' && openingPreview) { save = openingPreview.save; settings.cls = openingPreview.cls; openingPreview = null; } // (1.105) the tester's replay, left for the title: the hero is as it was
    mode = next;
    document.body.dataset.mode = mode;
    document.body.dataset.from = mode === 'gear' ? gearReturn : '';
    // Drop keyboard focus from buttons so Space parries instead of re-clicking one.
    if (mode === 'play' && document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    for (const id of ['title', 'town', 'pause', 'defeat', 'augment', 'travel', 'talk', 'read', 'journal', 'guide', 'anvil', 'auction', 'cashshop', 'expedition', 'casebook', 'talents', 'transfer', 'mp', 'trial', 'festival', 'chars', 'charmake', 'worlds', 'channels']) $(id).classList.toggle('hidden', mode !== id);
    if (mode === 'chars') renderChars(); // (15 Dec)
    else charStage.stop(); // (2.3)
    if (mode === 'title') { loginView(); refreshAccount(); } // (2.3) the login page
    // (2.3.1) Ko Ko: "a weird page that shows up mid transition from choose a world page to select a character, where
    // shows a character in the echo ring map". The world behind the menus (a hero in the old Echo Ring arena, made for
    // the title) showed through for a moment while the next screen came up. Nothing is drawn behind them now.
    document.body.classList.toggle('menu-on', MENU_SCREENS.has(mode));
    if (mode === 'pause') $('btn-fishbook').classList.toggle('hidden', !(world && world.player && world.player.angler)); // (2.4) fishing, once an angler has shown how
    if (mode === 'pause') { const can = !!(net && net.server && !net.alone && net.channel); $('btn-channel').classList.toggle('hidden', !can); if (can) $('btn-channel').textContent = `Change channel (now ${net.channel})`; }
    if (mode === 'charmake') renderCharMake();
    $('watch-badge').classList.toggle('hidden', mode !== 'watch');
    $('inventory').classList.toggle('hidden', mode !== 'gear');
    if (mode !== 'gear') tutorialPotOpen = false;
    if (mode !== 'gear' && renderer) renderer.frameHero = false; // (1.10)
    tooltip.hide();
    if (mode === 'gear') inventory.render(world);
    if (mode === 'gear') renderTrade();
    if (mode === 'town') {
      town.render(world);
      renderHall();
    }
    if (mode === 'augment') renderOffer();
    if (mode === 'play' && net && net.server && !net.alone && !settings.knowsPlayers) hintOnce('players', 'Press O (or click the server badge on the right) to see everyone on this world: look at their gear, invite them to a party, or go to them. Enter chats.', 10); // (0.75.4)
    if (mode === 'travel') renderTravel();
    if (mode === 'talk') renderTalk();
    if (mode === 'read') renderRead();
    if (mode === 'journal') renderJournal();
    if (mode === 'guide') renderGuide(); // (2.5.1)
    if (mode === 'anvil') renderAnvil(); // (2.5.2)
    if (mode === 'auction') auctionOpen(); // (2.5.3)
    if (mode === 'cashshop') { renderCashShop(); if (CONFIG.SYSTEM_TUTORIALS) later(200, () => { if (mode === 'cashshop') teach('cashshop'); }); } // (2.6.5)
    if (mode === 'expedition') expedOpen(); // (2.6.1)
    if (mode === 'casebook') openCasebook();
    if (mode === 'festival') renderFestival();
    if (mode === 'talents') {
      renderTalents();
      if (CONFIG.SYSTEM_TUTORIALS && talentsView === 'char' && document.querySelector('#ap-panel .sg-win')) teach('sigils');
    }
    talentBadge();
    if (mode === 'title') refreshTitle();
    tune();
    // "ends this run" is only true of an Echo Ring run (exploring just saves; the Weekly Echo says so on its button).
    if (mode === 'pause') renderPause(); // (1.64)
    if (mode === 'pause') $('pause-run-note').classList.toggle('hidden', world.mode !== 'arena' || !!trialRun);
    if (mode === 'pause' && trialRun) $('btn-town').textContent = 'End this Weekly Echo run';
    // (1.74.26) Ko Ko: "the leave the ring button and exit room button (found in esc menu) should be called return to start menu"
    else if (mode === 'pause' && world.practice) $('btn-town').textContent = 'Return to start menu';
    else if (mode === 'pause' && realmOn) $('btn-town').textContent = 'Leave the Test Realm'; // (2.12.0)
    else if (mode === 'pause' && net && net.server && world.mode === 'arena') $('btn-town').textContent = 'Return to start menu (with your spoils)';
    else if (mode === 'pause') $('btn-town').textContent = net ? (net.role === 'host' ? 'Return to start menu (closes the room)' : 'Return to start menu') : world.mode === 'explore' ? 'Save and return to start menu' : 'Return to start menu (with your spoils)'; // (1.9.23) home to Haven
    if (mode === 'pause') $('btn-wipe').classList.toggle('hidden', !!net || realmOn); // (2.12.0) never in the Test Realm
    if (mode === 'pause') renderSwitch();
    if (mode === 'pause') pauseView('main'); // (1.9.50) always opens on the short menu
    last = performance.now();
  }

  /** (1.9.10) The title screen's notice board: what's on now, and this week's rotations. */
  function titleNews() {
    const now = Date.now();
    const wk = huntWeek(now);
    const dateOf = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    // (1.35.4) on the page: a headline each, short enough never to be cut off. The whole of it: a window of its own
    // (Ko Ko: "happening now ... text is cut off (keep shorter or have a dedicated pop-up)").
    const items = [], heads = [];
    if (festivalOn(now, festForce)) {
      const FA = festivalAt(now); // (2.18.0) the run of the moment: Frostlight, then Lantern Nights each month
      heads.push(`<li class="fest"><b>${FA.name}</b> until ${dateOf(FA.end - 1)}</li>`);
      items.push(`<li class="fest"><b>${FA.name}</b> until ${dateOf(FA.end - 1)}. Lanterns drop out in the world: spend them at the stall (the Festival button) on a glow, a companion, a title and stickers.</li>`);
    }
    heads.push(`<li><b>World Boss:</b> ${esc(worldBossName(hallWeek(now)).replace(', the Great Echo', ''))}</li>`); // (2.20.1) short: these are never cut off
    heads.push(`<li><b>Nightmare hunts</b> change ${dateOf(huntEnds(now))}</li>`);
    items.push(`<li><b>This week's Nightmare hunts:</b> ${huntsFor(wk).map((t) => (ENEMIES[t] ? ENEMIES[t].name : t)).join(', ')}. New ones ${dateOf(huntEnds(now))}.</li>`);
    items.push(`<li><b>Breach twists:</b> ${breachTwists(wk).map((t, i) => `${BREACH_TWISTS[t].name} (level ${TWIST_AT[i]}+)`).join(', ')}.</li>`);
    heads.push('<li><b>New:</b> the World Boss, Rankings, a wiki</li>'); // (2.14.17); (2.20.1) it still named what was new in 2.14
    items.push(`<li><b>New (2.14):</b> monsters come in packs, and each kind cries out as it falls; gold flies to you; Multi Kill; a road of three quests before every Boss Hall boss; twelve side quests in the Deep; Walk there walks the guide line for you; hits, swings and parries sound like steel; Whirlwind draws a pack in; a Storied enemy arrives with a horn; the woods, caves, sea, wind and rain sound like places. All of it: <b>What's new</b>, below.</li>`);
    $('title-news').innerHTML = `<h3>Happening now</h3><ul>${heads.join('')}</ul><span class="tn-more">Read it all</span>`;
    $('title-newsbox-list').innerHTML = items.join('');
  }

  /**
   * (1.32) The title screen's portrait: the chosen class, and a thumbnail for each of its three subclasses (hover or
   * click one to see it large, with what it is; click the class's own to go back).
   */
  let classArtFor = null, classArtPick = null;
  let classArtPin = null; // (1.36.3) the path whose painting a click is keeping up
  function classArt(cls, pick = null) {
    if (!$('class-art')) return;
    if (classArtFor !== cls) { classArtFor = cls; classArtPick = null; classArtPin = null; pick = null; }
    else if (pick === undefined) pick = classArtPick;
    if (pick == null && classArtPin) pick = classArtPin; // (1.36.3) a path kept up by a click stays up
    classArtPick = pick;
    const sp = pick && SPECS[pick], c = CLASSES[cls];
    // (1.35) the page's centrepiece is drawn from the full painting (1024x1536); the small one shows until it has loaded
    const img = $('class-art-img'), src = `portraits/class/${pick || cls}.webp`, big = `portraits/class/large/${pick || cls}.webp`;
    if (img.dataset.art !== (pick || cls)) {
      img.dataset.art = pick || cls;
      img.src = src;
      // (1.35.2) the page takes its light from the painting: the same picture, blurred and dark, behind everything
      const bg = $('title-bg');
      if (bg) { const [a, b] = bg.children, next = a.classList.contains('on') ? b : a, prev = next === a ? b : a; next.style.backgroundImage = `url("${src}")`; next.classList.add('on'); prev.classList.remove('on'); }
      img.classList.remove('swap'); void img.offsetWidth; img.classList.add('swap');
      const full = new Image();
      full.onload = () => { if (img.dataset.art === (pick || cls)) img.src = big; };
      full.src = big;
    }
    img.alt = sp ? `${sp.name}, a ${c.name}'s path` : c.name;
    $('class-art-name').textContent = sp ? sp.name : c.name;
    $('class-art-blurb').textContent = sp ? sp.blurb : c.role;
    const box = $('class-art-paths');
    const ids = specsFor(cls); // (1.35.4) the three paths (the class itself is the page when none is pointed at)
    if (box.dataset.cls !== cls) {
      box.dataset.cls = cls;
      box.innerHTML = ids.map((id) => `<button type="button" class="class-art-thumb" data-art="${id}" title="${esc(id === cls ? c.name : SPECS[id].name)}"><img src="portraits/class/${id}.webp" alt="" draggable="false"><span>${esc(id === cls ? c.name : SPECS[id].name)}</span></button>`).join('');
      for (const b of box.children) {
        // (1.36.3) a click keeps that path's painting up (Ko Ko: "subclass portraits should stick when click on to let
        // players inspect better"); a click on the one kept lets it go. Pointing at another only looks at it.
        b.addEventListener('click', () => { classArtPin = classArtPin === b.dataset.art ? null : b.dataset.art; classArt(cls, classArtPin || b.dataset.art); });
        // (1.45) Ko Ko: "character portrait too jumpy, only change portraits when players click subclass rather than just
        // hovering". Pointing at a path no longer changes the painting.
      }
    }
    for (const b of box.children) { b.setAttribute('aria-pressed', b.dataset.art === classArtPin ? 'true' : 'false'); b.classList.toggle('look', b.dataset.art === pick && b.dataset.art !== classArtPin); }
    $('class-art').classList.toggle('pinned', !!classArtPin && pick === classArtPin);
    box.classList.toggle('has-pin', !!classArtPin); // (1.41.1) the other paths dim while one is chosen
    if (!box.dataset.wired) { box.dataset.wired = '1'; box.addEventListener('mouseleave', () => classArt(classArtFor, classArtPin)); box.addEventListener('focusout', (ev) => { if (!box.contains(ev.relatedTarget)) classArt(classArtFor, classArtPin); }); } // (1.35.4) away from the paths: the class again
  }

  function refreshTitle() {
    titleNews();
    const has = !!save;
    const c = CLASSES[settings.cls];
    $('class-desc').textContent = c.blurb; // (1.35) its role is on its button now
    classArt(settings.cls); // (1.32)
    // (0.57.2) Signed in on the server world: online is the main way to play, offline a quiet option.
    let online = null, who = '';
    try {
      const base = Online.baseOf(DEFAULT_SERVER);
      if (Online.sessionFor(base)) {
        online = Online.cachedChars(base)[settings.cls] || { level: 0 };
        who = Online.cachedName(base);
      }
    } catch (err) {
      online = null; // (before the server list is set up, at the very start)
    }
    // (1.35.2) each class's card says what hero you have there (the server's, signed in; this browser's, if not)
    for (const b of $('class-picker').children) {
      b.setAttribute('aria-pressed', b.dataset.cls === settings.cls ? 'true' : 'false');
      let lv = 0;
      try { if (online) lv = (Online.cachedChars(Online.baseOf(DEFAULT_SERVER))[b.dataset.cls] || {}).level || 0; else { const sv = b.dataset.cls === settings.cls ? save : loadSave(b.dataset.cls); lv = sv ? shownLevel(sv) : 0; } } catch (err) { lv = 0; }
      const tag = b.querySelector('.cp-lv');
      tag.textContent = lv ? `Level ${lv}` : 'New hero';
      tag.classList.toggle('new', !lv);
    }
    $('title-in').classList.toggle('hidden', !online);
    $('title-me').classList.toggle('hidden', !online);
    const aAn = (n) => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
    $('title-out').classList.toggle('hidden', !!online);
    if (online) {
      $('title-name').textContent = who || 'you';
      if (document.activeElement !== $('title-hero-name')) $('title-hero-name').value = settings.name || ''; // (1.9.31)
      $('btn-online').textContent = online.level ? `Play as ${c.name}, level ${online.level}` : `Begin as ${aAn(c.name)}`; // (1.35.2) the button names who you chose
      $('btn-explore-offline').textContent = has ? `Play offline (level ${shownLevel(save)})` : 'Play offline';
    }
    $('btn-explore').textContent = 'Play offline (this copy of the game, for testing)'; // (2.3) on the login page, off the live site
    // (1.12.7) the title's Echo Ring button is gone: the Ring is in Haven (since 1.9.23)
    $('btn-transfer').textContent = online ? 'Move offline saves to another browser' : 'Move saves to another browser';
    $('btn-fresh').dataset.armed = '';
    $('btn-fresh').textContent = 'Start fresh';
    const found = missingProgress();
    const lost = found && found.t !== settings.backupSeen ? found : null; // not after a deliberate fresh start
    const hint = $('title-restore');
    hint.classList.toggle('hidden', !lost);
    if (lost) {
      hint.innerHTML = '';
      hint.append(`Missing progress? A backup from ${new Date(lost.t).toLocaleDateString()} has ${describeSaves(lost)}.`);
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'link-btn';
      go.textContent = 'See backups';
      go.addEventListener('click', openTransfer);
      const hide = document.createElement('button');
      hide.type = 'button';
      hide.className = 'link-btn';
      hide.textContent = 'Hide';
      hide.addEventListener('click', () => {
        settings.backupSeen = lost.t;
        storeSettings(settings);
        refreshTitle();
      });
      hint.append(go, hide);
    }
    $('title-save').textContent = online
      ? `Offline, in this browser: ${account.gold.toLocaleString()} gold, ${account.tickets} starglass shard${account.tickets === 1 ? '' : 's'}.`
      : `${account.gold.toLocaleString()} gold and ${account.tickets} starglass shard${account.tickets === 1 ? '' : 's'}, shared by all your heroes.`;
  }

  function resetViews() {
    clearTimeout(defeatTimer);
    renderer.reset();
    hud.reset();
    hud.setGearBadge(Inventory.upgradeCount(world));
    acc = 0;
    freeze = 0;
    offerAt = 0;
  }

  /** Start a run in the arena. `startWave` must be a checkpoint the save has reached. */
  function startRun(fromSave, startWave) {
    const cost = ringCost(startWave || (fromSave && fromSave.maxCheckpoint) || 1); // (0.61.1) more than one shard, more the further in
    if (account.tickets < cost) {
      $('title-save').textContent = `Waking the Ring takes ${cost} starglass shards; you have ${account.tickets}. The things on the road above Haven carry them.`;
      return;
    }
    account.tickets -= cost;
    storeAccount(account);
    world = makeWorld({ save: fromSave, startWave, focus: ringFocus() });
    renderer.setEnvironment('arena');
    resetViews();
    sfx.unlock();
    setMode('play');
    arrive('The Echo Ring'); // (1.5)
  }

  /**
   * (1.9.23) Home from the Ring (left, lost, or the menu): Haven, where its stones are. The Ring's old camp page
   * (Blacksmith, Cache vault, Trainer) is no longer where anyone ends up: it was left over from before Haven.
   */
  function enterTown() {
    startExplore(); // (it says where you are as you arrive)
  }
  /** (1.9.23) Back to the title from the Weekly Echo (opened from there), with this hero's world ready behind it. */
  function trialHome() {
    if (mode !== 'title') persist();
    world = makeWorld({ save });
    renderer.setEnvironment('arena');
    resetViews();
    setMode('title');
  }
  /** (1.9.23) A fresh world from the save, quietly (after a Weekly Echo run or watching one), for the results page. */
  function trialReset() {
    world = makeWorld({ save });
    renderer.setEnvironment('arena');
    resetViews();
  }
  /** The Ring's old camp: the saved character standing in an empty arena (no longer reached; see enterTown). */
  function enterCamp() {
    if (mode !== 'title') persist();
    world = makeWorld({ save });
    renderer.setEnvironment('arena');
    resetViews();
    sfx.unlock();
    $('ring-bank').classList.add('hidden');
    town.lastCache = null;
    setMode('town');
    arrive('Haven'); // (1.5)
  }

  // ------------------------------------------------------- the Weekly Echo
  let trialRun = null; // { week, build, done } while a Weekly Echo run is being played
  let watching = null; // { inputs, i, endTick, name } while a top run is being watched
  const currentWeek = () => trialWeek(weekIndexAt(Date.now()));
  if (!settings.trialBuilds || typeof settings.trialBuilds !== 'object') settings.trialBuilds = {};
  const trialScreen = new TrialScreen({
    getBuild(cls) {
      const wk = currentWeek();
      const b = settings.trialBuilds[cls];
      return b && b.week === wk.index && !validateBuild(wk, b) ? b : Object.assign(defaultBuild(wk, cls), { week: wk.index });
    },
    setBuild(cls, b) {
      settings.trialBuilds[cls] = Object.assign({}, b, { week: currentWeek().index });
      storeSettings(settings);
    },
    enter: (b) => enterTrial(b),
    back: () => trialHome(), // (1.9.23) not the old camp
    watch: (id) => watchRun(id),
    submitPending: () => submitPending(),
  });

  function openTrial(result = null) {
    trialScreen.open(currentWeek(), world.cls, result);
    setMode('trial');
    submitPending();
    refreshAwards();
  }

  /**
   * (0.60) What the Weekly Echo has earned: a reward for each week taken part in (once a week, for this
   * browser's characters; an online character gets its own from the server world), and titles for
   * placing high. Shown on the Weekly Echo screen.
   */
  async function refreshAwards() {
    const box = $('trial-awards');
    const how = `Taking part each week earns +${WEEKLY_REWARD.fragments} Immortal Fragments, +${WEEKLY_REWARD.dust} Wishdust and +${WEEKLY_REWARD.tickets} starglass shards. When a week ends, first on a subclass's board is its <b>Champion</b> (and earns the Echo Champion weapon glow), and the top three and the top tenth earn titles too.`;
    if (!trialApi.online()) return (box.innerHTML = how);
    const me = trialApi.identity();
    if (!me) return (box.innerHTML = `${how} Put a run on the boards to take part.`);
    box.innerHTML = `${how} Checking your placings…`;
    const aw = await trialApi.awards(me.id);
    if (mode !== 'trial') return;
    if (!aw.ok) return (box.innerHTML = how);
    const places = Array.isArray(aw.places) ? aw.places : [];
    const title = bestTitle(places);
    const claimed = Array.isArray(account.weeklyClaimed) ? account.weeklyClaimed : [];
    const fresh = (aw.played || []).filter((w) => Number.isInteger(w) && !claimed.includes(w));
    const champion = places.some((x) => x.title === 'champion');
    const newGlow = champion && !(world.player.glows || []).includes('echoed');
    box.innerHTML = `${how}${title ? ` Your best title: <b>${esc(title)}</b>.` : ''} Weeks taken part in: ${(aw.played || []).length}.`;
    if ((fresh.length || newGlow) && !net && world.mode !== 'arena') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'primary';
      b.textContent = `Claim for ${CLASSES[world.cls].name}: ${fresh.length ? `+${WEEKLY_REWARD.fragments * fresh.length} Fragments, +${WEEKLY_REWARD.dust * fresh.length} Wishdust, +${WEEKLY_REWARD.tickets * fresh.length} shards` : ''}${newGlow ? `${fresh.length ? ' and ' : ''}the Echo Champion glow` : ''}`;
      b.addEventListener('click', () => {
        world.weeklyReward(fresh.length, champion);
        drainEvents();
        account.weeklyClaimed = [...claimed, ...fresh].slice(-60);
        storeAccount(account);
        persist();
        refreshAwards();
      });
      box.appendChild(b);
    }
  }

  function enterTrial(build) {
    const wk = currentWeek();
    const b = { cls: build.cls, spec: build.spec, talents: build.talents, ranks: build.ranks, autoAttack: settings.autoAttack !== false };
    world = buildTrialWorld(wk, b);
    world.recorder = [];
    renderer.setHeroClass(world.cls);
    if (world.player) renderer.preloadHeroes(world.cls, world.player.spec); // (2.5.3) its own form and looks, while the screen is up
    setGearClass(world.cls);
    trialRun = { week: wk, build: b, done: false };
    renderer.setEnvironment('arena');
    resetViews();
    sfx.unlock();
    setMode('play');
    hud.banner('The Weekly Echo', `Week ${wk.index + 1} · level ${wk.level}${TWISTS[wk.twist] ? ` · ${TWISTS[wk.twist].name}: ${TWISTS[wk.twist].desc}` : ''}`);
  }

  /** The run is over (fell, finished, out of time, or ended from the menu): keep it, send it, show it. */
  async function finishTrial() {
    if (!trialRun || trialRun.done) return;
    clearTimeout(defeatTimer);
    trialRun.done = true;
    const run = trialRun;
    const score = trialScore(world);
    const packed = await trialApi.packInputs(world.recorder || []);
    const payload = { week: run.week.index, version: SIM_VERSION, build: run.build, endTick: score.ticks, claim: { floor: score.floor, clearTick: score.clearTick }, inputs: packed };
    const best = !stale && keepTrialRun(run.week.index, run.build.spec, score, payload);
    trialRun = null;
    trialReset(); // (1.9.23)
    const result = { floor: score.floor, clearTick: score.clearTick, spec: run.build.spec, note: best ? 'Your best run with this subclass this week.' : 'Not better than your best this week.' };
    if (best && trialApi.online() && trialApi.identity()) {
      result.note = 'Checking your run…';
      openTrial(result);
      const r = await trialApi.submitRun(payload);
      result.note = submitNote(r);
      if (r.ok || [400, 409, 413, 422].includes(r.http)) markTrialSent(run.week.index, run.build.spec);
      trialScreen.render();
      trialScreen.refreshBoards();
    } else {
      if (best && trialApi.online()) result.note += ' Join the boards to put it on them.';
      openTrial(result);
    }
  }

  function submitNote(r) {
    if (!r.ok) return r.error || 'The boards could not be reached. Your run is kept here and will be sent next time.';
    if (r.status === 'verified') return `Checked and on the board: ${r.rank} of ${r.total}${r.total >= 20 ? `, better than ${r.better}% of them` : ''}.`;
    if (r.status === 'pending') return 'Received. It is queued to be checked and will appear on the board soon.';
    if (r.status === 'not-better') return 'Your best run this week is already on the board.';
    return r.message || 'Sent.';
  }

  /** Send any best runs that did not reach the boards yet (offline, or before joining). */
  let sending = false;
  async function submitPending() {
    if (sending || !trialApi.online() || !trialApi.identity()) return;
    sending = true;
    const wk = currentWeek().index;
    const runs = loadTrialRuns()[wk] || {};
    for (const spec of Object.keys(runs)) {
      const r = runs[spec];
      if (r.sent || !r.payload) continue;
      const res = await trialApi.submitRun(r.payload);
      if (res.ok || [400, 409, 413, 422].includes(res.http)) markTrialSent(wk, spec); // sent, or never acceptable: stop retrying
    }
    sending = false;
    if (mode === 'trial') {
      trialScreen.render();
      trialScreen.refreshBoards();
    }
  }

  /** Watch one of the week's top runs, replayed from its recording. */
  async function watchRun(id) {
    const r = await trialApi.fetchReplay(id);
    if (!r.ok) {
      hud.feedText(r.error || 'That run cannot be watched right now.');
      return;
    }
    const inputs = await trialApi.unpackInputs(r.inputs);
    world = buildTrialWorld(trialWeek(r.week), r.build);
    renderer.setHeroClass(world.cls);
    if (world.player) renderer.preloadHeroes(world.cls, world.player.spec); // (2.5.3) its own form and looks, while the screen is up
    setGearClass(world.cls);
    watching = { inputs, i: 0, endTick: r.endTick, name: r.name, ended: false };
    $('watch-badge').textContent = `Watching ${r.name}: floor ${r.floor} · Esc to stop · 2 to change speed`;
    renderer.setEnvironment('arena');
    resetViews();
    setMode('watch');
  }

  function stepWatch(dt) {
    const speed = watching.fast ? 2 : 1;
    acc += dt * speed;
    let steps = 0;
    while (acc >= CONFIG.TICK && steps < 12) {
      const w = watching;
      while (w.i < w.inputs.length && w.inputs[w.i][0] <= world.ticks) {
        const c = w.inputs[w.i][0] === world.ticks ? cleanCommand(w.inputs[w.i][1]) : null;
        if (c) world.command(c);
        w.i++;
      }
      world.step(CONFIG.TICK);
      acc -= CONFIG.TICK;
      steps++;
      drainEvents();
      if (!w.ended && (trialFinished(world) || world.ticks >= w.endTick)) {
        w.ended = true;
        hud.banner(`${w.name}: floor ${world.wave.cleared || 0}`, 'End of the run');
        setTimeout(() => mode === 'watch' && stopWatch(), 2500);
        break;
      }
    }
    if (steps >= 12) acc = 0;
  }

  function stopWatch() {
    watching = null;
    trialReset(); // (1.9.23)
    openTrial();
  }

  /** The Hall of Echoes card in the Ring camp: best waves per class and subclass. */
  function renderHall() {
    const hall = loadHall();
    const root = $('hall-list');
    root.innerHTML = '';
    for (const cls of Object.keys(CLASSES)) {
      const rows = [[cls, CLASSES[cls].name, 'hall-cls']];
      for (const k of Object.keys(SPECS)) if (SPECS[k].cls === cls) rows.push([`${cls}/${k}`, SPECS[k].name, 'hall-sub']);
      for (const [key, name, cl] of rows) {
        const rec = hall[key];
        const d = document.createElement('div');
        d.className = 'hall-row';
        d.innerHTML = `<span class="${cl}">${name}</span><b>${rec && rec.wave ? `wave ${rec.wave}` : '—'}${rec && rec.rift ? ` · rift ${rec.rift.tier}` : ''}</b>`;
        if (rec) d.title = `Set ${rec.at}`;
        root.appendChild(d);
      }
    }
  }

  /** Exploration: the open map, played by the explorer character. */
  function startExplore(fresh) {
    if (mode !== 'title' && !fresh) persist();
    world = makeWorld({ save, mode: 'explore' });
    renderer.setMap(world.map);
    resetViews();
    sfx.unlock();
    setMode('play');
    { const first = world.map; arrive(world.map ? world.map.name : 'Into the world').then(() => { if (first && world.map === first) warmMaps.add(first.id); }); } // (1.5); (1.96) and that map is loaded for the rest of the visit
    // (1.0) once the Wishkeep is open, the day starts there (Haven is a walk or the Waygate away)
    const home = world.homeMap ? world.homeMap() : 'town'; // (2.6.2) a new hero wakes in its class's town, not the Wishkeep
    if (home !== (world.map && world.map.id)) world.command({ type: 'travel', to: home });
    else hintOnce('explore', 'Haven is safe and heals you. Stand in the blue portal to travel to the Greenwood Trail.', 10);
    sizesTip();
  }
  /** (1.74.29) once, a little after you first set out: where to make things bigger (Ko Ko: "it should also be well known") */
  function sizesTip() { if (!settings.sizesTold) setTimeout(() => { if (!opening.active && mode === 'play' && !settings.sizesTold) { settings.sizesTold = true; storeSettings(settings); hud.hint('Text or buttons too small? Esc, then Settings, then Display: Interface size and Text size.', 9); } }, 12000); }

  // --------------------------------------------------------------- augments
  // (0.66) Auto-pick: take the offered augment that ranks highest in your own priority list (ui/augpriority.js).
  let autoSent = '';
  function augOrder() {
    return AugPri.orderFor(settings.augOrder, world.cls);
  }
  function autoAugment() {
    const offer = world.offer;
    if (!settings.autoAug || !offer || trialRun) return false;
    const key = `${world.wave.cleared}:${offer.choices.join()}`;
    if (autoSent === key) return true; // sent, waiting to hear back (online)
    autoSent = key;
    applyNow({ type: 'augment', id: AugPri.pickFrom(offer.choices, augOrder()) });
    return true;
  }
  /** The priority list: drag a row, or nudge it with the arrows. */
  function renderAugPriority() {
    const box = $('augpri-list');
    const order = augOrder();
    box.innerHTML = '';
    $('augpri-auto').checked = !!settings.autoAug;
    order.forEach((id, i) => {
      const a = AUGMENTS[id];
      const row = document.createElement('li');
      row.className = 'augpri-row' + (a.tier === 2 ? ' strong' : '') + (a.spec ? ' spec' : '');
      row.draggable = true;
      row.dataset.id = id;
      row.innerHTML = keyed(`<span class="augpri-n">${i + 1}</span><span class="augpri-what"><b>${esc(a.name)}</b>${a.spec ? `<small>${esc(SPECS[a.spec] ? SPECS[a.spec].name : a.spec)}</small>` : ''}<em>${esc(a.desc)}</em></span><span class="augpri-move"><button type="button" data-up="${id}" aria-label="Higher">▲</button><button type="button" data-down="${id}" aria-label="Lower">▼</button></span>`);
      box.appendChild(row);
    });
  }
  function moveAug(id, to) {
    const order = augOrder();
    const from = order.indexOf(id);
    if (from < 0) return;
    order.splice(from, 1);
    order.splice(Math.max(0, Math.min(order.length, to)), 0, id);
    settings.augOrder = Object.assign({}, settings.augOrder, { [world.cls]: order });
    storeSettings(settings);
    renderAugPriority();
  }

  function renderOffer() {
    const offer = world.offer;
    const root = $('augment-cards');
    root.innerHTML = '';
    if (!offer) return;
    popFresh(root); // (1.73) the picks cannot be clicked or keyed in their first second
    $('augment-eyebrow').textContent = offer.boss ? 'Boss defeated · stronger augments' : `Wave ${world.wave.cleared} cleared`;
    offer.choices.forEach((id, i) => {
      const a = AUGMENTS[id];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'aug-card' + (a.tier === 2 ? ' strong' : '');
      card.innerHTML = keyed(`<span class="aug-key"><kbd>${i + 1}</kbd></span>${svg(world.kit[a.slot]?.icon || a.slot)}<span class="aug-slot">${world.kit[a.slot]?.name || SLOT_LABEL[a.slot]}${a.tier === 2 ? ' · rare' : ''}</span><span class="aug-name">${a.name}</span><span class="aug-desc">${a.desc}</span>`);
      card.addEventListener('click', () => { if (!popTooSoon(root)) applyNow({ type: 'augment', id }); });
      root.appendChild(card);
    });
    const reroll = $('btn-reroll');
    reroll.textContent = world.rerolls > 0 ? `Reroll these three (${world.rerolls} left this run)` : 'No rerolls left this run';
    reroll.disabled = world.rerolls <= 0;
  }

  /** The Waygate's list: every map in order, with the ones not yet reached locked. */
  let travelStone = null; // the waystone the travel menu was opened from (null: the town Waygate)
  let travelGate = null; // (1.0) the Verge crossing it was opened from ('deep' or 'caelum'; null: not a crossing)
  // (1.102) Ko Ko: "can you also make a map button with m to see the map?" The atlas, opened anywhere to look at:
  // the same regions and dots, nothing travels (that is a Waygate's or a waystone's to do)
  let travelLook = false;
  let riftPick = null; // the rift tier chosen at the Waygate
  /**
   * (0.61.3) How strong the world is where you stand, for the Waygate ((1.89) the place's own strength, or Nightmare:
   * the one thing chosen). In Haven your own choice counts at once (on the server
   * world the copy's tier only catches up with the next update, so the picker showed the old one).
   */
  function myTier() {
    const p = world.player;
    const lead = !(net && net.role === 'client') || !!(net && net.server);
    if (lead && world.map && world.map.safe && p && p.worldTier === NIGHTMARE_TIER) return NIGHTMARE_TIER; // (1.89) Nightmare is the only thing chosen
    return world.worldTier();
  }
  /** (0.62) The Ring's next-wave key: X unless chosen otherwise ('enter' means Enter only). */
  function nextWaveKey() {
    const k = settings.nextWaveKey === undefined ? '2' : settings.nextWaveKey; // (1.34) 2 by default: X is a skill's key now (it was X)
    return k === 'enter' ? null : k;
  }
  function nextWaveLabel() {
    const k = nextWaveKey();
    return k ? `${k.toUpperCase()} or Enter` : 'Enter';
  }
  /** The Waygate's endgame part (0.26): the world tier and Echo Rifts. */
  let nmAbout = false; // (1.12.9) Nightmare's card, closed until "What's Nightmare?" (so the tabs stay near the top)
  function renderEndgame(root) {
    const p = world.player;
    const lead = !(net && net.role === 'client') || !!(net && net.server); // (0.55.2) on the server, everyone leads themselves
    const sub = (text) => {
      const h = document.createElement('p');
      h.className = 'travel-sub';
      h.textContent = text;
      root.appendChild(h);
    };
    const note = (text) => {
      const d = document.createElement('p');
      d.className = 'setting-desc';
      d.textContent = text;
      root.appendChild(d);
    };
    if (CONFIG.NIGHTMARE_ON && (world.northOpen ? world.northOpen(p) : p.tierMax >= 2)) { // (2.5.0) Standard or Nightmare: no choice while it is off
      // (1.12.9) Difficulty: its own block above the Waygate's tabs (whichever world you look at). (1.89) World Tiers
      // are gone: the one choice left is Standard or Nightmare, with Nightmare's card behind "What's Nightmare?"
      const block = document.createElement('div');
      block.className = 'tier-block';
      root.appendChild(block);
      const outer = root;
      root = block;
      sub('Difficulty');
      const row = document.createElement('div');
      row.className = 'tier-row';
      const cur = myTier();
      {
        // (1.89) Standard: every place as hard as it is, the same for everyone there (there are no tiers to pick)
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'ghost tiny tier-std' + (cur !== NIGHTMARE_TIER ? ' on' : '');
        sb.textContent = 'Standard';
        sb.disabled = !lead;
        sb.title = 'Every place is as hard as it is, the same for everyone there';
        sb.addEventListener('click', () => {
          if (myTier() !== NIGHTMARE_TIER) return; // (already so)
          applyNow({ type: 'setTier', tier: 1 });
          if (net && net.server) p.worldTier = 1;
          renderTravel();
        });
        row.appendChild(sb);
      }
      root.appendChild(row);
      // (1.9.25) World Tier VI: Nightmare. Its own button and a card that says what it is, what it pays, and how to open it
      {
        const open = p.tierMax >= NIGHTMARE_TIER, on = cur === NIGHTMARE_TIER, T = TIERS[NIGHTMARE_TIER], V = TIERS[MAX_TIER];
        const shown = nmAbout;
        {
          // (1.12.9) Nightmare in the same row as I to V
          const nb = document.createElement('button');
          nb.type = 'button';
          nb.className = 'ghost tiny tier-nm' + (on ? ' on' : '');
          nb.textContent = 'Nightmare';
          nb.disabled = !open || !lead;
          nb.title = open ? 'The hardest way to play: fought alone, and it grows to match you' : 'Beat The Unmade and The Quiet (the Deep\'s tenth Depth) to open Nightmare';
          nb.addEventListener('click', () => {
            applyNow({ type: 'setTier', tier: NIGHTMARE_TIER });
            if (net && net.server) p.worldTier = NIGHTMARE_TIER;
            renderTravel();
          });
          row.appendChild(nb);
          const about = document.createElement('button');
          about.type = 'button';
          about.className = 'link-btn nm-about';
          about.textContent = shown ? "Hide Nightmare's card ▴" : "What's Nightmare? ▾";
          about.addEventListener('click', () => { nmAbout = !shown; renderTravel(); });
          row.appendChild(about);
        }
        const card = document.createElement('div');
        card.className = 'nm-card' + (on ? ' on' : '') + (open ? '' : ' locked') + (shown ? '' : ' hidden');
        const got = STICKERS.filter((S) => S.boss && hasSticker(p, S.id)).length, all = STICKERS.filter((S) => S.boss).length;
        const wk = huntWeek(Date.now());
        const done = p.hunts && p.hunts.week === wk ? p.hunts.done : [];
        const days = Math.max(1, Math.ceil((huntEnds(Date.now()) - Date.now()) / 86400000));
        const names = huntsFor(wk).map((t) => `${done.includes(t) ? '✓ ' : ''}${ENEMIES[t] ? ENEMIES[t].name : t}`);
        const x = (a, b) => `${Math.round((a / b) * 10) / 10}×`;
        // (1.9.31) each boss: how long it lasts (the same for everyone) and what it pays this hero (their measured damage a
        // second on bosses, times that, against the Zenith's)
        const Z = world.zenithHp();
        const bossRow = (kind, label) => {
          const secs = NIGHTMARE_FIGHT[kind];
          const e = p.bossDps > 0 ? Math.round(((p.bossDps * secs * world.nmStepRoom(p)) / Z) * zenithEssencePerKill() * 100) / 100 : null; // (1.9.41) with room for your Dimension Steps
          return `<tr><th>${label}</th><td>${Math.round(secs / 60)} min</td><td>${e == null ? 'once it has your measure' : e < 0.01 ? 'under 0.01' : e}</td></tr>`;
        };
        const partied = (world.heroes && world.heroes.length > 1 && !(net && net.server)) || !!(net && net.roster && net.roster.party && net.roster.party.members && net.roster.party.members.length > 1);
        card.innerHTML = `<div class="nm-head"><span class="nm-num">☾</span><div><b>Nightmare</b><small>${on ? 'You are on it' : open ? 'Open to you' : 'Locked'}</small></div></div>
          <p class="nm-lede x-simple">The hardest way to play: <b>fought alone</b>, and every enemy grows to match you, so nothing is ever easy. Every blow also takes a share of your max health that <b>armour can't stop</b> (big wind-ups the most), so dodge and parry. Bosses are long fights that pay <b>Eternity Essence</b>, the real prize.</p>
          <p class="nm-lede x-detail">The world at its worst, <b>fought alone</b>, and never an easy fight, because <b>it scales with you</b>. Every enemy starts at <b>${x(T.hp, V.hp)} the health and damage of Caelum's and the Deep's (Peril V)</b>, then rises to match you: however hard you hit, nothing falls to a single blow, and the more health you have, the harder they hit. Every blow also deals <b>true damage</b>: 12% of your max health for a quick one, up to 45% for a long wind-up, which no armour or damage reduction lowers (taking more damage, as in a frenzy, raises it). No single hit takes more than 60% of your max health, so at full health you can't be one-shot; already hurt, you can. Dodge and parry.</p>
          <p class="nm-lede x-detail"><b>Bosses are a long fight for every class, sized to you.</b> The game measures how much damage you do a second, on bosses and on everything else (the second never below part of the first). A boss lasts its fight at your pace, in ${NIGHTMARE_FIGHT.bars} bars (step away and it only heals the bar it's on); the first one you meet takes your measure for ${NIGHTMARE_FIGHT.calib} seconds. Everything else takes at least ${NIGHTMARE_FIGHT.mob} seconds of your damage (${NIGHTMARE_FIGHT.elite} for an elite): never a one-shot, and each pays more EXP the more health that gives it (a hundred times the health, ten times the EXP). A boss pays as much Eternity Essence as its damage would on the Zenith's Granted, so the harder you hit, the more you earn a minute. They feint and strike early, and answer only to you: if anyone joins you they withdraw, and in a party the world is tier V.</p>
          <table class="nm-bosses"><thead><tr><th></th><th>Lasts</th><th>Pays you (Essence)</th></tr></thead><tbody>${bossRow('boss', 'A boss')}${bossRow('final', 'The Unmade, The Asker')}${bossRow('primordial', 'A Primordial')}${bossRow('granted', 'One of the Granted')}</tbody></table>
          <div class="nm-pay"><span><b>${x(T.exp, V.exp)}</b> EXP and gold</span><span><b>${x(T.loot, V.loot)}</b> drops</span><span><b>Mythic</b> or better, always</span><span>Chapter 1's bosses: half as much again from their hoard (less in the Deep), and a better Immortal</span><span>Every boss: its <b>sticker</b> (${got} of ${all})</span></div>
          <p class="nm-hunt x-detail"><b>Eternity Essence is the real prize.</b> A longer Dimension Step (the Loom) ends a Nightmare boss sooner for the same Essence: more an hour.</p>
          ${partied ? '<p class="nm-hunt"><b>You are with others:</b> Nightmare is fought alone, so with others the world is as it is for everyone, until you are on your own.</p>' : ''}
          <p class="nm-hunt x-detail"><b>The Nightmare Board</b> in every town ranks each class by the most Essence from one Nightmare boss. Its top ${NM_CHAMPIONS} are <b>Nightmare Champions</b> and wear wings of light, a laurel of gold and a trail of golden dust while they hold the place.${p.nmBest ? ` Your best: <b>${p.nmBest.ess.toLocaleString(undefined, { maximumFractionDigits: 2 })}</b>.` : ''}</p>
          <p class="nm-hunt">This week's hunts: <em>${names.join(' · ')}</em>. The first Nightmare win over each: +${HUNT.pay} Tearglass. New hunts in ${days} day${days === 1 ? '' : 's'}.</p>`;
        const go = document.createElement('button');
        go.type = 'button';
        go.className = on ? 'ghost' : 'nm-go';
        go.textContent = !open ? 'Beat The Unmade and The Quiet to open it' : on ? 'Back to the standard world' : 'Enter Nightmare';
        go.disabled = !open || !lead;
        go.addEventListener('click', () => {
          const t = on ? 1 : NIGHTMARE_TIER;
          applyNow({ type: 'setTier', tier: t });
          if (net && net.server && (t === 1 || p.tierMax >= NIGHTMARE_TIER)) p.worldTier = t; // (shown at once; the server's next update agrees)
          renderTravel();
        });
        card.appendChild(go);
        root.appendChild(card);
        if (on) {
          // (1.17) the rank wager: fight bosses above your measure, for Wishglass
          const w = p.nmWager || 0;
          const wr = document.createElement('div');
          wr.className = 'nm-wager';
          wr.innerHTML = `<div class="nm-wager-head"><b>Rank wager</b><span>${w > 0 ? `+${w} ranks: ${Math.round(Math.pow(10, w / 10) * 10) / 10}× health, ${w * 3}% harder hits, ${1 + Math.floor(w / 4)} Wishglass a boss${w ? ` and a ${Math.min(100, Math.round(w * 2.5))}% Starseal chance` : ''}` : 'Off: bosses are sized to your measure alone'}</span></div>
            <input type="range" min="0" max="30" step="1" value="${w}" aria-label="Ranks to wager above your measure">
            <p class="setting-desc">Nightmare's bosses never measure your Potentials, so the stronger they are, the higher you can wager and still win. Every ten ranks is ten times the boss's health. The wager is set from the next boss you meet.</p>`;
          const range = wr.querySelector('input');
          range.addEventListener('input', () => { wr.querySelector('.nm-wager-head span').textContent = range.value > 0 ? `+${range.value} ranks` : 'Off'; });
          range.addEventListener('change', () => {
            applyNow({ type: 'nmWager', n: +range.value });
            if (net && net.server) p.nmWager = +range.value;
            renderTravel();
          });
          root.appendChild(wr);
        }
      }
      note(lead ? 'Every place is as hard as it is, the same for everyone there: nobody picks a tier. Nightmare is the one choice, and it is yours alone.' : 'The party leader picks the difficulty.');
      root = outer;
    }
    sub('Echo Rift');
    if (!(p.bossKills.boss > 0)) {
      note('Rifts open once you have beaten The Warden out in the world.');
      return;
    }
    if (riftPick == null || riftPick > p.riftMax) riftPick = p.riftMax;
    const row = document.createElement('div');
    row.className = 'rift-row';
    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'ghost tiny';
    minus.textContent = '−';
    const label = document.createElement('span');
    label.className = 'rift-tier';
    label.textContent = `Tier ${riftPick}`;
    const plus = minus.cloneNode();
    plus.textContent = '+';
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'primary';
    go.textContent = 'Enter · 1 shard';
    go.disabled = !lead || p.tickets < 1;
    minus.disabled = riftPick <= 1;
    plus.disabled = riftPick >= p.riftMax;
    minus.addEventListener('click', () => { riftPick--; renderTravel(); });
    plus.addEventListener('click', () => { riftPick++; renderTravel(); });
    go.addEventListener('click', () => {
      setMode('play');
      applyNow({ type: 'enterRift', tier: riftPick });
    });
    row.append(minus, label, plus, go);
    root.appendChild(row);
    note(`${Math.round(RIFT.time / 60)} minutes to clear enough of a random map to call its guardian, then beat it. In time, the next tier opens, you get your shard back and a pile of loot. Highest tier so far: ${p.riftMax - 1 > 0 ? p.riftMax - 1 : 'none yet'}${p.riftBest ? ` (best ${p.riftBest.tier} in ${Math.floor(p.riftBest.secs / 60)}:${String(p.riftBest.secs % 60).padStart(2, '0')})` : ''}.${lead ? '' : ' The party leader opens rifts.'}${p.tickets < 1 ? ' You have no shards.' : ''}`);
  }
  /**
   * The Deep (0.54; its own panel, 0.57.2): not a world tier and not part of the world above. Each Depth
   * asks for Ember, which is what you let go of in your rebirths and stays with you through them.
   * Drawn as a stair going down: Ember against each Depth's need, which ones you can hurt, and the way
   * into each Primordial's domain.
   */
  function renderDeep() {
    const root = $('travel-deep');
    root.innerHTML = '';
    const p = world.player;
    const rb = p.rebirth || {};
    // (1.71.1) Ko Ko: "waystone in the quiet boss fight also can't lead to other the deep bosses (make all the deep maps
    // connected)": on a Depth's own map, its waystones open the whole stair too
    const inDeep = !!(MAPS[world.map.id] && MAPS[world.map.id].deep);
    if ((!inDeep && (travelStone != null || !world.map.safe)) || !(world.deepKnown(p) || (p.endings && p.endings.self > 0 && rb.n >= 1))) return;
    const lead = !(net && net.role === 'client') || !!(net && net.server);
    const ember = world.ember();
    const top = DEEP.depths[DEPTH_IDS[DEPTH_IDS.length - 1]].ember;
    const box = document.createElement('section');
    box.className = 'deep';
    box.dataset.region = 'deep'; // (1.12.6) its own Waygate tab
    box.setAttribute('aria-label', 'The Deep');
    const marks = DEPTH_IDS.map((d) => `<i style="left:${(DEEP.depths[d].ember / top) * 100}%" title="Depth ${DEEP.depths[d].numeral}: Resonance ${DEEP.depths[d].ember}"></i>`).join('');
    box.innerHTML = `<p class="deep-eyebrow">Below the Starwell</p>
      <h3 class="deep-name">The Deep</h3>
      <p class="deep-lede x-simple">Each Depth asks for a certain amount of <b>Resonance</b>. Have less and your blows barely land. Your Sigils give it: one for each Depth, found when you first walk in, grown by its daily mission (defeat ${SIGIL_DAILY.kills} enemies there).</p>
      <p class="deep-lede x-detail">It does not scale to you. What lives down here answers only to Resonance: short of what a Depth asks, your blows barely land; below half of it, every one is 1.</p>
      <p class="deep-note x-detail">A Primordial counts for you (its quest) only if you have its Depth's Resonance yourself, or nobody beside you does. Being carried down does not count.</p>
      <div class="deep-ember">
        <div class="deep-ember-n"><b>${ember}</b><span>Resonance</span></div>
        <div class="deep-gauge"><div class="deep-fill" style="width:${Math.min(100, (ember / top) * 100)}%"></div>${marks}</div>
      </div>
      <p class="deep-note x-detail">Each Sigil gives Resonance by its level (30 at level 1, 220 at 20) and a little main stat. See them in the Stats window (L).</p>`;
    const stair = document.createElement('div');
    stair.className = 'deep-stair';
    // (1.9.25) a Depth is its domain now (Descend), not a world tier for every map: nothing to choose up here
    const qmD = questMapsNow(); // (1.13.8)
    DEPTH_IDS.forEach((d, i) => {
      const D = DEEP.depths[d];
      const open = world.depthOpen(p, d);
      const seen = (rb.deepMax || 0) >= d || open; // (0.57.6) the first Depth's domain opens in the main story
      const s = emberScale(ember, D.ember);
      const row = document.createElement('div');
      row.className = 'deep-step' + (world.map.id === DEEP.depths[d].map ? ' on' : '') + (open ? '' : ' sealed') + (open && s.one ? ' futile' : open && s.dealt < 1 ? ' short' : '');
      row.style.setProperty('--step', i);
      const state = !open ? (p.level < DEEP.level ? 'Sealed · level 100 first, in this life' : 'Sealed · the story opens it') : s.one ? 'You cannot hurt anything here' : s.dealt < 1 ? `Your blows land at ${Math.round(s.dealt * 100)}%` : 'You are ready';
      const pick = document.createElement('div'); // (1.9.25) what this Depth is (no longer a choice for every map)
      pick.className = 'deep-pick';
      pick.dataset.map = D.map;
      pick.title = open ? `${MAPS[D.map] ? MAPS[D.map].name : D.name}: enemies of level ${MAPS[D.map].level} to ${MAPS[D.map].level + MAPS[D.map].levelSpan}, Ember ${D.ember} asked.` : ''; // (level 200)
      pick.innerHTML = `<span class="deep-num">${D.numeral}</span><span class="deep-what"><b>${D.name}${qmD[D.map] ? questMarks(qmD[D.map]) : ''}</b><small>${D.title} · Lv ${MAPS[D.map].level} · Ember ${D.ember}</small><em>${world.map.id === D.map ? 'You are here · ' : ''}${state}</em></span>`;
      row.appendChild(pick);
      const dom = DEEP.depths[d].map;
      if (seen && MAPS[dom]) {
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'deep-go';
        go.textContent = 'Descend';
        go.title = `Travel to ${MAPS[dom].name}, where the Primordial of ${D.title} waits`;
        go.disabled = !open || world.map.id === dom;
        go.addEventListener('click', () => {
          setMode('play');
          applyNow({ type: 'travel', to: dom });
        });
        row.appendChild(go);
      }
      stair.appendChild(row);
    });
    box.appendChild(stair);
    if (!lead) {
      const n = document.createElement('p');
      n.className = 'deep-note';
      n.textContent = 'The party leader leads the way down.';
      box.appendChild(n);
    }
    root.appendChild(box);
  }

  // (0.64) Mind-Locked: a ring in the middle of the screen that empties as the lock runs out and flashes
  // white for each crack (the moment a parry press breaks it). Driven by events, so it works online too.
  const lockUi = { el: null, end: 0, total: 1, raf: 0 };
  function mindLockEl() {
    if (lockUi.el) return lockUi.el;
    const el = document.createElement('div');
    el.id = 'mindlock';
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="ml-ring"><svg viewBox="0 0 100 100"><circle class="ml-track" cx="50" cy="50" r="44"/><circle class="ml-left" cx="50" cy="50" r="44" pathLength="100"/></svg><b>Mind-Locked</b><span>Parry when it cracks</span></div>';
    document.body.appendChild(el);
    return (lockUi.el = el);
  }
  function mindLockTick() {
    const el = lockUi.el;
    if (!el || !el.classList.contains('on')) return;
    const left = Math.max(0, lockUi.end - performance.now() / 1000);
    el.querySelector('.ml-left').style.strokeDashoffset = String(100 - (left / lockUi.total) * 100);
    if (left <= 0) return mindLockHide();
    lockUi.raf = requestAnimationFrame(mindLockTick);
  }
  function mindLockShow(time, short) {
    const el = mindLockEl();
    const now = performance.now() / 1000;
    lockUi.end = Math.max(lockUi.end, now + time);
    lockUi.total = Math.max(0.1, lockUi.end - now);
    el.classList.toggle('short', !!short);
    el.classList.add('on');
    cancelAnimationFrame(lockUi.raf);
    mindLockTick();
  }
  function mindLockHide() {
    if (!lockUi.el) return;
    lockUi.el.classList.remove('on', 'crack', 'slip');
    lockUi.end = 0;
    cancelAnimationFrame(lockUi.raf);
  }
  function mindLockCrack() {
    const el = lockUi.el;
    if (!el || !el.classList.contains('on')) return;
    el.classList.add('crack');
    setTimeout(() => el.classList.remove('crack'), CONFIG.MIND_LOCK.crack * 1000);
    sfx.ui();
  }
  function mindLockSlip() {
    const el = lockUi.el;
    if (!el) return;
    lockUi.end += CONFIG.MIND_LOCK.miss;
    el.classList.remove('slip');
    void el.offsetWidth;
    el.classList.add('slip');
  }

  /** Caelum (0.64): the Granted's four maps, above the Starwell, each asking for an Animus. */
  function renderCaelum() {
    const root = $('travel-deep');
    const p = world.player;
    // (1.3.2) and at a waystone in Caelum itself: its other maps (it showed only the world below)
    const inCaelum = !!CAELUM.maps[world.map.id];
    if ((travelStone != null || !world.map.safe) && !inCaelum) return;
    if (!world.questState('lives') && !world.caelumAll(p)) return;
    const taken = !!world.questState(CAELUM.quest) || world.caelumAll(p);
    const animus = p.animus || 0;
    const res = resonance(p.sig), topRes = caelumNeed(1); // (14 Dec) Resonance in Animus's place
    const box = document.createElement('section');
    box.className = 'deep caelum';
    box.dataset.region = 'caelum'; // (1.12.6) its own Waygate tab
    box.setAttribute('aria-label', 'Caelum');
    const marks = CAELUM.ids.map((id) => `<i style="left:${(caelumNeed(CAELUM.maps[id].animus) / topRes) * 100}%" title="${CAELUM.maps[id].name}: Resonance ${caelumNeed(CAELUM.maps[id].animus)}"></i>`).join('');
    const compact = travelStone != null && inCaelum; // (1.9.23) at a waystone up here: just the floors
    box.innerHTML = compact ? `<p class="travel-sub">Caelum</p>` : `<p class="deep-eyebrow">Above the Starwell</p>
      <h3 class="deep-name">Caelum</h3>
      <p class="deep-lede x-simple">Where the Granted live. Each map asks for <b>Resonance</b>, from your Sigils (the Sigil of Caelum grows by its daily mission up here). Without enough, their amber attacks take most of your health, so parry them perfectly.</p>
      <p class="deep-lede x-detail">Where the Granted live. They do not care how strong you are; they ask for Resonance, from your Sigils. Short of what a map asks, their Dominions (the amber warnings) take most of your health and lock your mind, the ground flickers, and only a near-perfect parry turns them. Nearly impossible. Never quite.</p>
      <div class="deep-ember">
        <div class="deep-ember-n"><b>${res}</b><span>Resonance</span></div>
        <div class="deep-gauge"><div class="deep-fill" style="width:${Math.min(100, (res / topRes) * 100)}%"></div>${marks}</div>
      </div>
      ${needList(CAELUM.maps[world.map.id] ? null : gateLack(world, 'caelum', p), p.quests && p.quests.sky1 ? CAELUM_GATE_WAS : GATES.caelum, p)}<p class="deep-note">${world.caelumAll(p) ? 'All four of the Granted have fallen to your account: every map of Caelum is open, on every class.' : taken ? 'Walk the maps in order: each one\'s far portal leads to the next, and the Waygate remembers every one you reach.' : `Wren's quest ${QUESTS[CAELUM.quest].name} opens the way.`}</p>`;
    const stair = document.createElement('div');
    stair.className = 'deep-stair';
    const qmC = questMapsNow(); // (1.13.8)
    CAELUM.ids.forEach((id, i) => {
      const C = CAELUM.maps[id];
      const lackC = CAELUM.maps[world.map.id] ? null : gateLack(world, 'caelum', p); // (1.47, 1.52) from below: this hero's own level and power
      const open = world.caelumOpen(id, p) && !lackC;
      const short = animusShort(animus, C.animus);
      const row = document.createElement('div');
      row.className = 'deep-step' + (world.map.id === id ? ' on' : '') + (open ? '' : ' sealed') + (open && short ? ' futile' : '');
      row.style.setProperty('--step', i);
      const state = lackC ? `Not yet · ${[lackC.level ? `level ${lackC.level} (you are ${p.level})` : '', lackC.cp ? `Combat Power ${lackC.cp.toLocaleString()} (you have ${Math.round(lackC.have).toLocaleString()})` : ''].filter(Boolean).join(' and ')}` : !taken ? 'Sealed · the story opens it' : !open ? 'Not reached yet · walk on from the last map' : short ? `Short of its Resonance: nearly impossible` : 'You are ready';
      const info = document.createElement('div');
      info.className = 'deep-pick';
      info.dataset.map = id; // (1.71.1) its badge
      info.innerHTML = `<span class="deep-num">${C.numeral}</span><span class="deep-what"><b>${C.name}${qmC[id] ? questMarks(qmC[id]) : ''}</b><small>Resonance ${caelumNeed(C.animus)}</small><em>${state}</em></span>`;
      row.appendChild(info);
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'deep-go';
      const hereN = inCaelum ? CAELUM.maps[world.map.id].n : 0; // (1.9.23) down a floor is a descent
      go.textContent = world.map.id === id ? 'You are here' : C.n < hereN ? 'Descend' : 'Ascend';
      go.title = open ? `Travel to ${C.name}${short ? `. You have ${res} of the ${caelumNeed(C.animus)} Resonance it asks: you may go, but it will not be fair.` : ''}` : '';
      go.disabled = !open || world.map.id === id;
      go.addEventListener('click', () => {
        setMode('play');
        applyNow({ type: 'travel', to: id });
      });
      row.appendChild(go);
      stair.appendChild(row);
    });
    box.appendChild(stair);
    root.appendChild(box);
  }

  // (1.9.4) The Frostlight Festival: today's jobs, lanterns, and the stall
  const festForce = new URLSearchParams(location.search).get('fest') === '1' ? true : undefined;
  const NIGHTS_FIRST = NIGHTS.first;
  let festSeen = 0; // (1.9.20) seconds in play, so the festival's hint waits for the opening ones
  const hudShown = { ready: false }; // (2.17.0) set once the bar has been laid out for this hero (nothing is "new" on arrival)
  function festivalButton() {
    // (2.6.3) the first minutes, not overwhelming: a button for what is not yours yet waits until it is. The Expedition's
    // from level 100 (or once its quest is taken), the Auction House's from level 10, the Festival's from level 5
    if (world && world.player) {
      const L = world.player.level || 1;
      let top = L;
      // (2.17.0) the account's highest hero, for every button below (it was read only for the Expedition): what one hero
      // has opened, a second hero of the same player is not made to wait for
      if (L < EXPEDITION.from) { try { top = Math.max(L, ...(net ? (onlineChars() || []).map((c) => c.level || 1) : expedLocalLevels())); } catch (e) { top = L; } } // (any hero of the account at 100 opens it for all)
      const show = (id, from, why) => {
        const el = $(id), was = el.classList.contains('hidden'), hide = top < from;
        el.classList.toggle('hidden', hide);
        // the first time a button appears in play, say so once and let it glow a while (a new thing, one at a time)
        if (was && !hide && hudShown.ready && L === from && mode === 'play') { el.classList.add('hud-new'); later(12000, () => el.classList.remove('hud-new')); if (why) hud.feedText(why); }
      };
      $('btn-exped').classList.toggle('hidden', top < EXPEDITION.from && !world.questState('expedition'));
      // Ko Ko, 22 December 2026: "slowly building players' knowledge of the game and its progression systems". A new hero's
      // bar: Inventory, Skills, Guide, Journal, Map, Help, Menu. Then one at a time: the bestiary at 5 (a few kinds met),
      // emotes and the Cash Shop at the First Job (10: other people, and looks), the Auction House at the Second (30:
      // something worth selling; it was 10).
      show('btn-casebook', 5, 'New: Ex Voto (B), a page for every kind of enemy you have met.');
      show('btn-emotes', 10, 'New: emotes and stickers (Shift+X).');
      show('btn-cashshop', 10, null); // (2.6.5) looks, never power
      show('btn-auction', 30, 'New: the Auction House, to buy and sell with other players.');
      hudShown.ready = true;
    }
    const open = stallOpen(Date.now(), festForce) && world && world.mode === 'explore' && !(world.player && world.player.level < FESTIVAL.from); // (2.17.0) from the First Job (it was 5)
    $('btn-festival').classList.toggle('hidden', !open);
    if (!open) return;
    const f = world.player.festival;
    const today = f && f.day === dayIndex(Date.now()) ? f.paid.length : 0;
    const left = festivalOn(Date.now(), festForce) ? FEST_DAILY.length - today : 0;
    $('festival-badge').classList.toggle('hidden', !left);
    $('festival-badge').textContent = left || '';
    // (1.9.20) say so once, the first time a hero sees it
    if (mode === 'play') festSeen++;
    // (1.9.23) the keys nobody guesses, told once, after the opening minute
    if (festSeen > 50 && $('hint').classList.contains('hidden')) hintOnce('keys_intro', 'Tip: press Shift+X for emotes and stickers, and M for the map. The Help button (or ?) lists every key.', 9);
    if (festivalOn(Date.now(), festForce) && festSeen > 15 && $('hint').classList.contains('hidden')) hintOnce('fest_intro_' + festivalAt(Date.now()).id, "The festival is on! Beat enemies near your level, and bosses, to fill the festival's bar: each time it fills it pays lanterns. The blue Festival button (by Menu) has the bar, today's jobs and the stall.", 10);
  }
  function renderFestival() {
    const p = world.player, f = p.festival;
    const on = festivalOn(Date.now(), festForce);
    const day = dayIndex(Date.now());
    const lanterns = (p.misc && p.misc.lantern) || 0;
    const FA = festivalAt(Date.now()); // (2.18.0) the run of the moment
    const ends = new Date(FA.end - 1).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
    const stallEnds = new Date(FA.end + FA.stall - 1).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
    const nextRun = (() => { const d = new Date(Math.max(Date.now(), FA.end)); const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); return new Date(Math.max(t, NIGHTS_FIRST)).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); })();
    const fNow = festForce == null && f.eid !== FA.id ? { ...f, bought: {} } : f; // (a record from an earlier run: its limits are not this run's)
    { const h = document.querySelector('#festival .card-head h2'); if (h) h.textContent = FA.name; }
    const jobs = FEST_DAILY.map((d) => {
      const n = f.day === day ? f.prog[d.id] || 0 : 0;
      const done = f.day === day && f.paid.includes(d.id);
      return `<div class="fest-job${done ? ' done' : ''}"><span>${done ? '✓ ' : ''}${d.text}</span><em>${done ? 'done' : d.need > 1 ? `${n} / ${d.need}` : ''}</em><b>+${d.pay}</b></div>`;
    }).join('');
    const shop = FEST_SHOP.map((S) => {
      const owned = S.once && f.owned.includes(S.id);
      const left = festLeft(fNow, S.id), out = S.limit && left <= 0; // (1.99) so many a hero, an event
      return `<button type="button" class="fest-buy${owned || out ? ' owned' : ''}" data-fbuy="${S.id}" ${owned || out || lanterns < S.cost ? 'disabled' : ''}><b>${S.name}</b><span>${S.desc}</span><em>${owned ? 'Yours' : out ? `All ${S.limit} bought` : `${S.cost} lanterns${S.limit ? ` · ${left} of ${S.limit} left` : ''}`}</em></button>`;
    }).join('');
    // (1.99) the bar: enemies near your level, and bosses, fill it; each fill pays, up to a cap a day
    const today = f.day === day, barPaid = today ? f.barPaid || 0 : 0, barNow = today ? f.bar || 0 : 0, capped = barPaid >= FEST_BAR.cap;
    const bar = `<div class="fest-bar${capped ? ' full' : ''}" role="img" aria-label="The festival bar: ${barNow} of ${FEST_BAR.need}"><i style="width:${capped ? 100 : Math.round((barNow / FEST_BAR.need) * 100)}%"></i><span>${capped ? 'Full for today' : `${barNow} / ${FEST_BAR.need}`}</span></div>`
      + `<p class="fest-bar-note"><b>${barPaid}</b> of ${FEST_BAR.cap} lanterns from the bar today. An enemy within ${FEST_BAR.range} levels of you fills it by ${FEST_BAR.kill} (an elite ${FEST_BAR.elite}, a Storied one ${FEST_BAR.storied}); a boss by ${FEST_BAR.boss}, and the first time you beat each boss in a day, by ${FEST_BAR.daily}. Each time it fills: ${FEST_BAR.pay} lanterns.</p>`;
    $('festival-body').innerHTML = `
      <p class="setting-desc">${on
        ? `Haven has hung its lights${FA.snow ? " and the snow's come in" : ' again'}. Until ${ends}, beating enemies near your own level, and bosses, fills the festival's bar, and each time it fills it pays <b>Frostlight Lanterns</b>. A few small jobs each day pay more. Spend them at the stall below.`
        : `The lights are down for now, but the stall stays open until ${stallEnds}, so spend what you have left. Lanterns you keep carry over: the lights go up again on ${nextRun}.`}</p>
      <div class="fest-purse"><b>${lanterns}</b> Frostlight Lanterns</div>
      ${on ? `<h3 class="fest-h">The bar <span>fills as you fight; empties each day</span></h3>${bar}` : ''}
      ${on ? `<h3 class="fest-h">Today's jobs <span>(new ones every day at ${new Date(Date.UTC(2026, 0, 1)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} your time)</span></h3><div class="fest-jobs">${jobs}</div>` : ''}
      <h3 class="fest-h">The stall <span>keepsakes are only sold during the festival; some things have a limit for each hero</span></h3>
      <div class="fest-shop">${shop}</div>`;
    for (const b of $('festival-body').querySelectorAll('[data-fbuy]')) b.addEventListener('click', () => { applyNow({ type: 'festBuy', id: b.dataset.fbuy }); renderFestival(); });
  }
  let breachShopOpen = false; // (1.9.1)
  let flashbackNext = false; // (1.9.21) the next arrival is back through the tear
  // (1.12.6) The Waygate in tabs, one per part of the world (Lacuna, the world below, the Deep, Caelum): it opens on
  // the part you're standing in (from Haven, the last one you looked at), and in each, the maps one of your quests
  // needs you on come first. It was one long scroll, with Lacuna at the very bottom.
  // (1.12.9) The first tab is the world the gate stands in (Votum's gates open on Votum, Lacuna's on Lacuna); the
  // others follow in the order the story opens them. More worlds join this list in their turn.
  const TRAVEL_REGIONS = [['world', 'Votum'], ['deep', 'The Deep'], ['caelum', 'Caelum'], ['lacuna', 'Lacuna']];
  let travelTab = '';
  let travelTabAt = null; // (a tab picked on this map, at this gate, wins over the map's own region)
  const regionOfMap = (id) => { const m = MAPS[id]; return !m ? 'world' : m.lacuna ? 'lacuna' : m.deep ? 'deep' : CAELUM.maps[id] ? 'caelum' : 'world'; };
  /** Which maps your active quests need you on: { mapId: [quest names] }. */
  /**
   * Which maps your quests need you on: { mapId: [{ id, name, cat, text, ready }] }. (1.13.8) Every kind of goal (a foe
   * or a boss wherever it lives, someone to find, a choice to make), and a town for each quest ready to hand in there.
   */
  function questMapsNow() {
    const out = {};
    const p = world.player;
    const add = (m, e) => { if (m && MAPS[m]) { const l = (out[m] = out[m] || []); if (!l.some((x) => x.id === e.id)) l.push(e); } };
    for (const id in p.quests || {}) {
      const st = p.quests[id], q = QUESTS[id];
      if (!q || (st.s !== 'active' && st.s !== 'ready')) continue;
      const cat = QUEST_CATS[q.cat] ? q.cat : 'side';
      if (st.s === 'ready') {
        const giver = world.questTaker(q.giver), town = (NPCS[giver] && NPCS[giver].map) || 'town';
        add(town, { id, name: q.name, cat, ready: true, text: `Done: hand it in to ${NPCS[giver] ? NPCS[giver].name : 'its giver'}` });
        continue;
      }
      const text = questStepsLine(questSteps(world, id, q, st)); // (1.104) every condition, the same way
      for (const m of questMaps(q)) add(m, { id, name: q.name, cat, text });
    }
    return out;
  }
  /** (1.13.8) A map's quest marks: an icon for each kind of quest there (main story, side story...), each with its quests on hover. */
  function questMarks(list) {
    const order = Object.keys(QUEST_CATS);
    const by = {};
    for (const e of list) (by[e.ready ? 'ready' : e.cat] = by[e.ready ? 'ready' : e.cat] || []).push(e);
    const kinds = Object.keys(by).sort((a, b) => (a === 'ready' ? -1 : order.indexOf(a)) - (b === 'ready' ? -1 : order.indexOf(b)));
    const icons = kinds.map((k) => {
      const C = k === 'ready' ? { icon: '✔', name: 'Ready to hand in' } : QUEST_CATS[k];
      const tip = `<b>${esc(C.name)}</b>` + by[k].map((e) => `<div class="tq-tip"><b>${esc(e.name)}</b><span>${esc(e.text)}</span></div>`).join('');
      return `<i class="tq tq-${k}" data-tq="${esc(tip).replace(/"/g, '&quot;')}">${C.icon}${by[k].length > 1 ? `<sub>${by[k].length}</sub>` : ''}</i>`;
    }).join('');
    return `<span class="travel-quests">${icons}${list.length === 1 ? `<em>${esc(list[0].name)}</em>` : ''}</span>`;
  }
  /** A map row's quest marks, and the row tagged so it can be sorted to the top of its part. */
  function markQuestRow(btn, id, qm) {
    const list = qm[id];
    if (!list) return;
    btn.classList.add('quest-here');
    btn.dataset.quest = '1';
    btn.querySelector('b').insertAdjacentHTML('beforeend', questMarks(list));
  }
  /** Move a part's quest rows to its top (keeping their order), after any heading. */
  function questRowsFirst(rows) {
    const q = rows.filter((b) => b.dataset.quest), rest = rows.filter((b) => !b.dataset.quest);
    return q.concat(rest);
  }
  function applyTravelTabs() {
    const card = $('travel-list').parentElement;
    let bar = $('travel-tabs');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'travel-tabs';
      bar.className = 'travel-tabs';
      card.insertBefore(bar, $('travel-here'));
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-region]');
        if (!b) return;
        travelTab = b.dataset.region;
        travelTabAt = `${world.map.id}|${travelStone}`;
        applyTravelTabs();
      });
    }
    // (1.12.9) difficulty first (it's every world's), then the tabs
    // (1.13.2) a newly drawn one replaces the last; a tab switch (nothing new drawn) keeps the one there
    const tb = $('travel-here').querySelector('.tier-block');
    if (tb) {
      card.querySelectorAll(':scope > .tier-block').forEach((x) => x.remove());
      bar.before(tb);
    }
    const tierFixed = (r) => { const blk = card.querySelector(':scope > .tier-block'); if (blk) blk.classList.toggle('fixed', r !== 'world'); }; // (1.13.8)
    const els = [...card.querySelectorAll('[data-region]:not(.travel-tab)')];
    const homeR = regionOfMap(world.map.id);
    const regions = TRAVEL_REGIONS.filter(([r]) => els.some((e) => e.dataset.region === r)).sort((a, b) => (b[0] === homeR) - (a[0] === homeR));
    card.classList.toggle('tabbed', regions.length >= 2); // (the "Lacuna · Chapter 2" heading is the tab's name then)
    if (regions.length < 2) {
      bar.innerHTML = '';
      bar.classList.add('hidden');
      for (const e of els) e.classList.remove('region-off');
      tierFixed(regions.length ? regions[0][0] : homeR);
      return;
    }
    const has = (r) => regions.some(([x]) => x === r);
    const picked = travelTabAt === `${world.map.id}|${travelStone}` && has(travelTab);
    // the world this gate stands in, unless you picked another tab at this gate
    const tab = picked ? travelTab : has(homeR) ? homeR : regions[0][0];
    const quests = (r) => els.filter((e) => e.dataset.region === r).reduce((n, e) => n + (e.dataset.quest ? 1 : e.querySelectorAll('.deep-what .travel-quests').length), 0); // (1.13.8) and the maps marked inside the Deep's and Caelum's panels
    bar.classList.remove('hidden');
    bar.innerHTML = regions.map(([r, name]) => `<button type="button" class="travel-tab${r === tab ? ' on' : ''}" data-region="${r}">${name}${quests(r) ? ` <i title="Maps your quests need you on">◆ ${quests(r)}</i>` : ''}</button>`).join('');
    for (const e of els) e.classList.toggle('region-off', e.dataset.region !== tab);
    tierFixed(tab);
  }

  // (1.13.8) a quest mark's details on hover (the kind, and each quest there with its goal)
  {
    const card = $('travel-list') && $('travel-list').closest('.menu-card');
    if (card) {
      card.addEventListener('mouseover', (e) => { const t = e.target.closest('.tq'); if (t && t.dataset.tq) tooltip.show(t.dataset.tq, t); });
      card.addEventListener('mouseout', (e) => { if (e.target.closest('.tq')) tooltip.hide(); });
    }
  }
  // (1.71.1) Ko Ko: "special icons for all the maps ... when opening the waygate or waystone. This is so players won't have
  // to read the text and can even just rely on the icon alone". Each map's own oil painting (assets/art, the loading
  // screen's) as a round badge at the head of its row; a map without a painting of its own borrows its region's.
  const MAP_ART = { town: 'land_haven_frost_hr', greenwood: 'land_greenwood_hr', fen: 'land_fen', ridge: 'land_ridge', keep: 'land_keep', frost: 'land_frost', dunes: 'land_dunes', hollow: 'land_hollow', spire: 'land_spire', maw: 'land_maw', sanctum: 'land_sanctum', wilds: 'land_wilds', asterfell: 'land_asterfell', starwell: 'land_starwell', skyroad: 'land_skyroad', answers: 'land_answers', wants: 'land_wants', zenith: 'land_zenith', wishkeep: 'land_wishkeep', verge: 'land_verge', glade: 'land_glade', sunmere: 'land_sunmere_hr', brightwater: 'land_brightwater', cairnfold: 'land_cairnfold', watchtower: 'land_watchtower', tear: 'dark_tear', ashden: 'land_deep_ash', ashcourt: 'dark_husks_hr', brokencircle: 'dark_cradle', palekeep: 'land_palekeep', archive: 'land_archive', throne: 'dark_fallen_throne_hr', seam: 'dark_seam', lastmoment: 'dark_lastmoment', loosening: 'dark_naming', holding: 'land_quiet', deep6: 'land_deep_ash', deep7: 'land_drowned', deep8: 'land_undergrowth', deep9: 'land_choir', deep10: 'land_quiet' };
  function mapBadges(root) {
    for (const el of root.querySelectorAll('[data-map]:not(.has-badge)')) {
      const art = MAP_ART[el.dataset.map] || (MAPS[el.dataset.map] && MAPS[el.dataset.map].lairOf && MAP_ART[MAPS[el.dataset.map].lairOf]);
      if (!art) continue;
      const i = document.createElement('img');
      i.className = 'map-badge'; i.alt = ''; i.draggable = false; i.loading = 'lazy'; i.src = `art/${art}.webp`;
      i.onerror = () => i.remove();
      el.classList.add('has-badge'); el.prepend(i);
    }
  }
  function renderTravel() {
    const look = travelLook;
    $('travel-title').textContent = look ? 'The map' : 'Where to?';
    $('btn-travel-close').innerHTML = look ? 'Close <kbd>M</kbd>' : 'Stay here <kbd>Esc</kbd>';
    document.querySelector('.travel-card').classList.toggle('looking', look);
    if (look) {
      // (1.102) the map alone: no tabs, no waystones, nothing to travel by
      const bar = $('travel-tabs');
      if (bar) { bar.innerHTML = ''; bar.classList.add('hidden'); }
      document.querySelectorAll('.travel-card > .tier-block').forEach((x) => x.remove());
      for (const id of ['travel-here', 'travel-deep', 'travel-guide-slot', 'travel-list']) { const el = $(id); if (el) el.innerHTML = ''; }
      $('travel-eyebrow').textContent = MAPS[world.map.id] ? MAPS[world.map.id].name : 'Map';
      $('travel-desc').textContent = 'Each dot is a map, joined as their portals join them. Point at one for its enemies and their levels. ◆ marks a map one of your quests needs you on. Click a region to look closer; right-click to zoom out. To travel, use a Waygate or a waystone: they reach every map of a region whose town you have found.';
      renderAtlas($('travel-list'), questMapsNow());
      mapBadges(document.querySelector('.travel-card') || document);
      return;
    }
    { const bar = $('travel-tabs'); if (bar) bar.classList.remove('hidden'); }
    if (travelGate) {
      const bar = $('travel-tabs');
      if (bar) bar.classList.add('hidden');
      document.querySelectorAll('.travel-card > .tier-block').forEach((x) => x.remove());
      return renderCrossing(travelGate);
    }
    renderTravelBody();
    applyTravelTabs();
    const card = document.querySelector('.travel-card') || document; mapBadges(card); // (1.71.1)
  }

  // (1.88) The atlas. Ko Ko, 12 December 2026: "I would like the waystone to have a region with dots that represents
  // each map showing the mob levels when hovered plus the map name, much like maplestory. You may also add icons."
  // The Waygate's and the waystones' Votum page is a map now: first the regions along the mountain road (each one's
  // painting as a medallion), then a region's own map, a dot for every map in it joined as their portals join them.
  // Pointing at a dot names it and says what lives there and at what levels, how that sits with your level, which of
  // your quests need it and (on a server) how many players are there; a click travels, by the Waygate's old rule (a map
  // you have walked into). Data: sim/regions.js; the ways between maps are read from the maps' own portals.
  let atlasRegion = null; // the region shown (null: all of Votum)
  let atlasFar = false; // (level 200) the world page shown: the mountain road, or the Far Lands
  let atlasAt = ''; // where the atlas was last opened from: opening it somewhere else starts on that place's region
  const ATLAS_KIND = { town: ['⌂', 'Town'], boss: ['♛', "A boss's room"], danger: ['!', 'Danger map'], side: ['', 'Side map'], road: ['', 'Road'] };
  /** Other players on each map (a server world's roster): { mapId: n }. */
  function atlasPlayers() {
    const out = {};
    if (net && net.server && !net.alone && net.roster) for (const pl of net.roster.players || []) if (pl.pid !== net.pid && pl.map) out[pl.map] = (out[pl.map] || 0) + 1;
    return out;
  }
  /** What the atlas shows of one map for this hero: found or not, whether the gate goes there, how its levels sit. */
  function atlasState(id, qm) {
    const m = MAPS[id], p = world.player, here = id === world.map.id, kind = mapKind(id), lv = mapLevels(id);
    const knows = (x) => x === 'town' || (world.mapKnown ? world.mapKnown(x) : p.visited.includes(x)) || !!qm[x];
    let known = false, can = false, why = '', hidden = false;
    if (m.lairOf) {
      known = here || knows(m.lairOf);
      why = `Walked into, through the door on ${MAPS[m.lairOf].name}.`;
    } else if (m.fromTier) {
      const told = !m.unlock || world.questState(m.unlock) === 'done';
      hidden = !!m.unlock && !world.questState(m.unlock) && !here;
      can = told && world.northOpen(p); // (1.89) once The Unmade has fallen (it was: from World Tier II)
      known = can;
      why = !told ? `Finish ${QUESTS[m.unlock].name} first.` : can ? '' : 'Opens once The Unmade has fallen.';
    } else if (m.safe && m.farOpen && !knows(id)) {
      // (level 200) a Far Lands town: the Waygate opens it at its region's level, walked there or not
      known = true; can = p.level >= m.farOpen;
      why = can ? '' : `Opens to a hero of level ${m.farOpen}.`;
    } else if (m.safe) {
      // (1.92) a town: Haven always, a region's once you have walked into it
      known = can = id === 'town' || knows(id);
      if (!known) {
        const from = (m.portals || []).map((g) => g.to).find((to) => MAPS[to] && knows(to));
        why = from ? `Not found yet. Walk there from ${MAPS[from].name}: then the Waygate reaches it.` : 'Not found yet. Walk into it once, and the Waygate reaches it.';
      }
    } else {
      // (2.15.2) Ko Ko: "All mob maps unlocked, but teleport only once the region's town is visited": every hunting map
      // shows (its name and levels); the Waygate takes you to any in a region whose town you have walked into
      const field = !!(world.wayField && world.wayField(id));
      known = can = knows(id) || field;
      if (!known && world.wayField && !m.lairOf && !m.bossOnly && world.mapReachable(id)) {
        const tn = regionTown(id);
        known = true; // shown: name, levels, what lives there
        why = `Find ${MAPS[tn].name} first (walk into it once): then the Waygate takes you to every map of its region.`;
      } else if (!known) {
        const from = (m.portals || []).map((g) => g.to).find((to) => MAPS[to] && !MAPS[to].lairOf && knows(to));
        why = from ? `Not found yet. Walk there from ${MAPS[from].name}.` : 'Not found yet. It is reached on foot, through the portals.';
      }
    }
    const seen = known || here || (m.portals || []).some((g) => MAPS[g.to] && !MAPS[g.to].lairOf && knows(g.to));
    if (here) can = false;
    if (can && travelLook) { can = false; why = (world.wayReaches && !world.wayReaches(id)) ? 'Reached on foot, through the portals.' : 'A Waygate or a waystone travels there.'; } // (1.102) the map is for looking
    if (can && world.wayReaches && !world.wayReaches(id)) {
      // (1.92) the Waygate and the waystones reach towns only: everything else is walked to
      can = false;
      const tn = regionTown(id), tk = tn === 'town' || knows(tn);
      why = tn === world.map.id ? 'Reached on foot from here, through the portals.' : tk ? `Reached on foot. The nearest town is ${MAPS[tn].name}.` : `Reached on foot. Its region's town, ${MAPS[tn].name}, is not found yet.`;
    }
    const nmOn = !m.safe && myTier() === NIGHTMARE_TIER; // (on Nightmare every enemy is level 100, sized to the hero)
    let fit = '', note = '';
    if (lv && nmOn) { fit = 'fit'; note = `On Nightmare every enemy here is level ${CONFIG.ENDGAME_LEVEL}, sized to you.`; }
    else if (lv && m.fromTier) { fit = p.level >= CONFIG.ENDGAME_LEVEL ? 'fit' : 'hard'; note = `Every enemy here is level ${CONFIG.ENDGAME_LEVEL}: ${tierLabel(mapTier(id))}.`; }
    else if (lv) {
      const over = lv[0] - p.level;
      if (p.level > lv[1] + 2) { fit = 'old'; note = p.level > lv[1] + LEVEL_BAND.full ? 'You have outgrown it: its enemies pay little EXP.' : 'You have nearly outgrown it: only its strongest enemies still pay in full.'; }
      else if (over > LEVEL_BAND.full) { fit = 'hard'; note = `${over} levels above you: ${over >= 10 ? 'very dangerous' : 'dangerous'}, and less EXP than enemies within ${LEVEL_BAND.full} levels of you.`; }
      else { fit = 'fit'; note = 'A good match for your level.'; }
    }
    return { id, m, kind, lv, here, known, seen, can, why, hidden, fit, note };
  }
  /** A dot's tooltip. */
  function atlasTip(S, qm, crowd) {
    const { m, kind, lv } = S;
    if (!S.seen) return `<b class="at-tn">Somewhere not found yet</b><div class="at-tl">${esc(S.why)}</div>`;
    const foes = m.bossOnly && m.boss && ENEMIES[m.boss] ? [ENEMIES[m.boss].name] : Object.keys(m.roster || {}).sort((x, y) => m.roster[y] - m.roster[x]).map((t) => (ENEMIES[t] ? ENEMIES[t].name : '')).filter(Boolean);
    const levels = !lv ? 'A safe place: you heal here' : lv[0] === lv[1] ? `Level ${lv[0]}` : `Enemies level ${lv[0]} to ${lv[1]}`;
    const n = crowd[S.id] || 0;
    return `<b class="at-tn">${esc(m.name)}</b><span class="at-tk k-${kind}">${esc(ATLAS_KIND[kind][1])}</span>`
      + `<div class="at-tl">${esc(levels)}</div>`
      + (foes.length ? `<div class="at-tf">${esc([...new Set(foes)].join(' · '))}</div>` : '')
      + (m.blurb ? `<div class="at-tb">${esc(m.blurb)}</div>` : '')
      + (fieldOn(S.id) ? `<div class="at-tf">${FIELD_BOSSES[fieldOn(S.id)].elder ? 'Elder' : 'Field boss'}: ${esc(FIELD_BOSSES[fieldOn(S.id)].name)}, level ${fieldLevel(fieldOn(S.id))}${fieldBeaten(world.player, fieldOn(S.id)) ? ' (beaten)' : ''}</div>` : '') // (1.95)
      + (S.note ? `<div class="at-tnote ${S.fit}">${esc(S.note)}</div>` : '')
      + (qm[S.id] ? qm[S.id].map((e) => `<div class="tq-tip"><b>◆ ${esc(e.name)}</b><span>${esc(e.text)}</span></div>`).join('') : '')
      + (n ? `<div class="at-tp">${n} other player${n === 1 ? '' : 's'} here</div>` : '')
      + `<div class="at-ta">${S.here ? 'You are here.' : S.can ? 'Click to travel there.' : esc(S.why)}</div>`;
  }
  /** (1.93) A region's log, under its map: each line counted, what is still to do, and what finishing it gives. */
  function atlasLog(rid) {
    const p = world.player, L = regionLog(p, rid), Z = REGION_PRIZE[rid];
    if (!L.length || !Z) return '';
    const n = L.filter((x) => x.done).length, paid = (p.regionsDone || []).includes(rid);
    const rows = L.map((x) => `<li class="${x.done ? 'done' : ''}"><i>${x.done ? '✓' : ''}</i><b>${esc(x.name)}</b><span>${x.have} of ${x.need}</span>${x.done ? '' : `<small>${esc(x.next)}</small>`}</li>`).join('');
    return `<div class="atlas-log${paid ? ' paid' : ''}"><div class="al-head"><b>Region log</b><span>${n} of ${L.length}</span><em>${paid ? `Finished: the title ${esc(Z.name)} is yours` : `Finish it for the title ${esc(Z.name)}, ${Z.sand} Recasting Sand and ${Z.gold.toLocaleString('en-US')} gold`}</em></div><ul>${rows}</ul></div>`;
  }
  function renderAtlas(list, qm) {
    const key = `${world.map.id}|${travelStone}|${travelLook ? 'look' : ''}`;
    if (atlasAt !== key) { atlasAt = key; atlasRegion = regionOf(world.map.id); atlasFar = !!(atlasRegion && REGIONS[atlasRegion] && REGIONS[atlasRegion].far); }
    const crowd = atlasPlayers(), p = world.player;
    const box = document.createElement('div');
    box.className = 'atlas';
    box.dataset.region = 'world';
    const pct = ([x, y]) => `left:${x}%;top:${(y / 62) * 100}%`;
    const tips = new Map();
    if (!atlasRegion || !REGIONS[atlasRegion]) {
      // all of Votum: a medallion for each region, joined along the road
      const onPage = (rid) => !!REGIONS[rid].far === atlasFar; // (level 200) the road's regions, or the Far Lands'
      const lines = atlasFar ? '' : regionRoads().filter(([a, b]) => onPage(a) && onPage(b)).map(([a, b]) => `<line x1="${REGIONS[a].at[0]}" y1="${REGIONS[a].at[1]}" x2="${REGIONS[b].at[0]}" y2="${REGIONS[b].at[1]}"/>`).join('');
      const meds = REGION_IDS.filter(onPage).map((rid) => {
        const R = REGIONS[rid], band = regionBand(rid), ids = Object.keys(R.maps);
        const st = ids.map((id) => atlasState(id, qm));
        const found = st.some((x) => x.known && !x.m.safe) || rid === regionOf(world.map.id) || rid === 'greenwood' || (R.far && p.level >= R.from);
        const here = rid === regionOf(world.map.id), quest = ids.some((id) => qm[id]), n = ids.reduce((a, id) => a + (crowd[id] || 0), 0);
        const fits = band && p.level >= band[0] - 2 && p.level <= band[1];
        const lg = regionLog(p, rid); // (1.93) its log, counted on the medallion
        tips.set(rid, `<b class="at-tn">${esc(R.name)}</b><div class="at-tl">${band ? `Levels ${band[0]} to ${band[1]}` : ''}</div><div class="at-tb">${esc(R.land)}</div>${found ? '' : '<div class="at-tnote hard">You have not been there yet.</div>'}${n ? `<div class="at-tp">${n} other player${n === 1 ? '' : 's'} there</div>` : ''}<div class="at-ta">Click to open its map.</div>`);
        return `<button type="button" class="at-region${here ? ' here' : ''}${found ? '' : ' unfound'}${fits ? ' fit' : ''}" data-rg="${rid}" style="${pct(R.at)}"><span class="at-med"><img alt="" draggable="false" src="art/${R.art}.webp"></span><b>${esc(R.name)}</b><small>${band ? `Lv ${band[0]} to ${band[1]}` : ''}${found && lg.length ? ` · ${(p.regionsDone || []).includes(rid) ? 'log ✓' : `log ${lg.filter((x) => x.done).length}/${lg.length}`}` : ''}</small>${quest ? '<i class="at-q" title="One of your quests needs you here">◆</i>' : ''}${n ? `<i class="at-n">${n}</i>` : ''}${here ? '<i class="at-you">You</i>' : ''}</button>`;
      }).join('');
      // (level 200) and the places off the road: the Deep under Haven, Lacuna through the crack past the Starfall,
      // Caelum above Stormspire; each opens its own tab of the Waygate once it is open to this hero
      const card = $('travel-list').parentElement;
      const BEYOND = [
        ['deep', 'The Deep', 'land_deep_ash', [32, 53], 'greenwood', 'Under Haven: five Depths, each asking more Ember', ['deep6', 'deep10']],
        ['caelum', 'Caelum', 'land_skyroad', [93, 12], 'stormspire', 'The sky above the mountain: four Granted', ['skyroad', 'zenith']],
        ['lacuna', 'Lacuna', 'land_glade', [55, 14], 'starfall', 'Through the crack past the Starfall: Chapter 2', ['glade', 'holding']],
      ];
      let beyondLines = '';
      const beyond = (atlasFar ? [] : BEYOND).map(([tab, name, art, at, from, land, [a, b]]) => {
        const tabHere = !!card.querySelector(`[data-region="${tab}"]:not(.travel-tab)`); // its tab at this gate
        const open = tabHere || (tab === 'deep' ? !!(p.rebirth && p.rebirth.deepMax >= 6) : tab === 'caelum' ? CAELUM.ids.some((id) => world.caelumOpen(id)) : !!(world.questState('l_wake') || (p.visited || []).includes('glade')));
        const lo = LEVELS_200[a], hi = Math.min(CONFIG.MAX_LEVEL, LEVELS_200[b] + 4), here = regionOfMap(world.map.id) === tab;
        const fits = p.level >= lo - 2 && p.level <= hi;
        beyondLines += `<line class="beyond" x1="${REGIONS[from].at[0]}" y1="${REGIONS[from].at[1]}" x2="${at[0]}" y2="${at[1]}"/>`;
        tips.set('tab:' + tab, `<b class="at-tn">${esc(name)}</b><div class="at-tl">Levels ${lo} to ${hi}</div><div class="at-tb">${esc(land)}</div>${tabHere ? '<div class="at-tnote">Click to see its maps</div>' : open ? '<div class="at-tnote">Its maps are a tab of the Waygate</div>' : '<div class="at-tnote hard">Not open to you yet: the story leads there</div>'}`);
        return `<button type="button" class="at-region at-beyond${here ? ' here' : ''}${open ? '' : ' unfound'}${fits ? ' fit' : ''}" data-tab="${tab}" aria-disabled="${!tabHere}" style="${pct(at)}"><span class="at-med"><img alt="" draggable="false" src="art/${art}.webp"></span><b>${esc(name)}</b><small>Lv ${lo} to ${hi}</small>${here ? '<i class="at-you">You</i>' : ''}</button>`;
      }).join('');
      // (level 200) a door between the two pages: the Far Lands from the road, the road from the Far Lands
      const farIds = REGION_IDS.filter((rid) => REGIONS[rid].far), farLo = Math.min(...farIds.map((rid) => REGIONS[rid].from));
      const door = atlasFar
        ? `<button type="button" class="at-region at-beyond at-page" data-page="road" style="${pct([6, 54])}"><span class="at-med"><img alt="" draggable="false" src="art/land_greenwood_hr.webp"></span><b>The Mountain Road</b><small>Back to Votum's road</small></button>`
        : `<button type="button" class="at-region at-beyond at-page${p.level >= farLo ? ' fit' : ''}" data-page="far" style="${pct([8, 12])}"><span class="at-med"><img alt="" draggable="false" src="art/land_cairnfold.webp"></span><b>The Far Lands</b><small>Lv ${farLo} to 160</small></button>`;
      tips.set('page', atlasFar ? '<b class="at-tn">The Mountain Road</b><div class="at-tb">Haven to the Starfall, the Deep, Caelum and Lacuna</div>' : `<b class="at-tn">The Far Lands</b><div class="at-tl">Levels ${farLo} to 160</div><div class="at-tb">Eight lands off the road, two or three for every twenty levels: any of them will do.</div><div class="at-tnote">Click to see them</div>`);
      const bands = atlasFar ? FAR_BANDS.map((B, i) => `<i class="at-band" style="${pct([22 + i * 32, 4])}">Levels ${B.from} to ${B.from + 20}</i>`).join('') : '';
      box.innerHTML = (atlasFar ? `<div class="atlas-bar"><b>The Far Lands</b><span>Off the road, for levels 100 to 160: two or three lands for every twenty levels, each with its own town and story</span></div>`
        : `<div class="atlas-bar"><b>Votum</b><span>The mountain road, from Haven up to where the star fell, and what lies under and beyond it</span></div>`)
        + `<div class="atlas-stage world${atlasFar ? ' far' : ''}"><svg viewBox="0 0 100 62" preserveAspectRatio="none" aria-hidden="true">${lines}${beyondLines}</svg>${bands}${meds}${beyond}${door}</div>`;
    } else {
      const rid = atlasRegion, R = REGIONS[rid], band = regionBand(rid), L = regionLinks(rid);
      const st = {};
      for (const id of Object.keys(R.maps)) st[id] = atlasState(id, qm);
      const shown = (id) => st[id] && !st[id].hidden;
      // (2.15.4) Ko Ko: "take reference to maplestory maps. for example there is no road so it looks weird": each way between
      // two maps is drawn as a road (a dark verge, a pale track, stones along it), not a dashed line
      const road = (cls, x1, y1, x2, y2) => ['verge', 'track', 'stones'].map((k) => `<line class="rd ${k} ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`).join('');
      const lines = L.inside.filter(([a, b]) => shown(a) && shown(b)).map(([a, b]) => road(st[a].seen && st[b].seen ? '' : 'dim', R.maps[a][0], R.maps[a][1], R.maps[b][0], R.maps[b][1])).join('');
      // the ways out: from the map they leave by, toward the next region's side of the page
      const exits = L.out.filter((o) => shown(o.from)).map((o) => {
        const [x, y] = R.maps[o.from], [ex, ey] = (R.exits && R.exits[o.region]) || [REGIONS[o.region].at[0] >= R.at[0] ? 95 : 5, y];
        return { o, x, y, ex, ey };
      });
      const exitLines = exits.map((e) => road('out', e.x, e.y, e.ex, e.ey)).join('');
      const exitBtns = exits.map((e) => `<button type="button" class="at-exit ${e.ex > 85 ? 'east' : e.ex < 15 ? 'west' : ''}" data-rg="${e.o.region}" style="${pct([e.ex, e.ey])}" title="The road goes on to ${esc(REGIONS[e.o.region].name)}">${e.ex < 15 ? '‹ ' : ''}${esc(REGIONS[e.o.region].name)}${e.ex < 15 ? '' : ' ›'}</button>`).join('');
      const dots = Object.keys(R.maps).filter(shown).map((id) => {
        const S = st[id], n = crowd[id] || 0;
        tips.set(id, atlasTip(S, qm, crowd));
        const lvText = !S.seen ? '' : S.lv ? (S.lv[0] === S.lv[1] ? `Lv ${S.lv[0]}` : `Lv ${S.lv[0]} to ${S.lv[1]}`) : '';
        return `<button type="button" class="at-dot k-${S.kind}${S.here ? ' here' : ''}${S.seen ? '' : ' unseen'}${S.known ? '' : ' unfound'}${S.can ? ' can' : ''}${S.fit ? ' f-' + S.fit : ''}" data-at="${id}" aria-disabled="${S.can ? 'false' : 'true'}" style="${pct(R.maps[id])}"><i class="at-pip">${S.seen ? ATLAS_KIND[S.kind][0] : '?'}</i><span class="at-label"><b>${S.seen ? esc(S.m.name) : '???'}</b>${lvText ? `<small>${lvText}</small>` : ''}</span>${qm[id] ? '<i class="at-q">◆</i>' : ''}${n ? `<i class="at-n">${n}</i>` : ''}${S.here ? '<i class="at-you">You</i>' : ''}</button>`;
      }).join('');
      // (2.15.4) Ko Ko: "let players know that they need to travel to the region town first before they can tp to a specific
      // mob map": said on the page itself, not only in a map's tip
      const town = regionTown(Object.keys(R.maps)[0]), townFound = !town || town === 'town' || world.mapKnown(town);
      const townNote = !townFound ? `<div class="atlas-town-note">⌂ Walk into <b>${esc(MAPS[town].name)}</b> once: from then on the Waygate takes you to any map of ${esc(R.name)}.</div>` : '';
      box.innerHTML = `<div class="atlas-bar"><button type="button" class="at-back ghost" data-rg="">‹ Votum</button><b>${esc(R.name)}</b><span>${band ? `Levels ${band[0]} to ${band[1]} · ` : ''}${esc(R.land)}</span><span class="at-zoom">Right-click: zoom out</span></div>${townNote}`
        + `<div class="atlas-stage"><img class="atlas-art" alt="" draggable="false" src="art/${R.art}.webp"><svg viewBox="0 0 100 62" preserveAspectRatio="none" aria-hidden="true">${lines}${exitLines}</svg>${dots}${exitBtns}</div>`
        + `<div class="atlas-key"><span><i class="at-pip k-road"></i>Road</span><span><i class="at-pip k-side"></i>Side map</span><span><i class="at-pip k-danger">!</i>Danger map</span><span><i class="at-pip k-boss">♛</i>Boss's room</span><span><i class="at-pip k-town">⌂</i>Town</span><span><i class="at-n">2</i>Players there</span></div>`
        + atlasLog(rid);
    }
    box.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]'); // (level 200) the Deep, Caelum, Lacuna: their own tab
      if (t) { if (t.getAttribute('aria-disabled') !== 'true') { tooltip.hide(); travelTab = t.dataset.tab; travelTabAt = `${world.map.id}|${travelStone}`; applyTravelTabs(); } return; }
      const pg = e.target.closest('[data-page]'); // (level 200) the road, or the Far Lands
      if (pg) { atlasFar = pg.dataset.page === 'far'; atlasRegion = null; tooltip.hide(); return renderTravel(); }
      const r = e.target.closest('[data-rg]');
      if (r) { atlasRegion = r.dataset.rg || null; tooltip.hide(); return renderTravel(); }
      const d = e.target.closest('.at-dot');
      if (!d || !d.classList.contains('can')) return;
      tooltip.hide();
      setMode('play');
      applyNow({ type: 'travel', to: d.dataset.at });
    });
    const tipFor = (e) => { const t = e.target.closest('.at-dot, .at-region'); const h = t && tips.get(t.dataset.at || t.dataset.rg || (t.dataset.tab && 'tab:' + t.dataset.tab) || (t.dataset.page && 'page')); if (h) tooltip.show(h, t.querySelector('.at-pip, .at-med') || t); };
    // (2.15.2) Ko Ko: "add right click on the map to zoom out etc just like maple": a region's map out to Votum (or the
    // Far Lands' page back to the road); on Votum itself, right-click closes the look-only map
    box.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      tooltip.hide();
      if (atlasRegion) { atlasFar = !!(REGIONS[atlasRegion] && REGIONS[atlasRegion].far); atlasRegion = null; sfx.ui(); return renderTravel(); }
      if (atlasFar) { atlasFar = false; sfx.ui(); return renderTravel(); }
      if (travelLook) { setMode('play'); sfx.ui(); }
    });
    box.addEventListener('mouseover', tipFor);
    box.addEventListener('focusin', tipFor);
    box.addEventListener('mouseout', (e) => { if (e.target.closest('.at-dot, .at-region')) tooltip.hide(); });
    box.addEventListener('focusout', () => tooltip.hide());
    list.appendChild(box);
  }

  function renderTravelBody() {
    renderDeep();
    renderCaelum();
    const list = $('travel-list');
    list.innerHTML = '';
    const p = world.player;
    // (1.9.23) at a waystone up in Caelum, only where you'd go from there: this map's other stones, Haven, the Verge
    // and Caelum's other maps (the rest of the world is a Waygate away, and it made the list a long scroll)
    const caelumStone = travelStone != null && !!CAELUM.maps[world.map.id];
    // (1.9.25) Nightmare bosses were a switch here: Nightmare is World Tier VI now (renderEndgame)
    // (1.9.27) Unbound Breaches were a row here (a level to pick, hunting, the exchange): they are a world event now,
    // explained with the others (and the exchange) in Ex Voto's Events pages
    // From a waystone: the other waystones on this map come first (only you go there).
    const here = $('travel-here');
    here.innerHTML = '';
    { const gs = $('travel-guide-slot'); if (gs) gs.innerHTML = ''; } // (1.60) what your quest asks of this gate: first, under the title
    const stones = travelStone != null ? world.map.waystones || [] : [];
    // (1.33.1) The trail brought you to this stone or gate: say where it goes on from here, and offer it in one click.
    // (Ko Ko, 8 December 2026: "The dotted line guides do not help after bringing the players to the waystone, where
    // new players might not know which map to teleport to.")
    {
      let dest = null, why = '';
      for (const q of hud.trailQuests || []) {
        const t = guideTarget(world, q);
        if (t && (t.gate || t.stone)) { dest = t.gate || t.stone; why = QUESTS[q] ? QUESTS[q].name : ''; break; }
        if (t) break; // (its trail ends on this map: nothing to travel for)
      }
      if (!dest && !(hud.trailQuests || []).some((q) => QUESTS[q] && QUESTS[q].cat === 'main')) {
        const am = hud.autoMain && hud.autoMain.slice(2), next = am && QUESTS[am] && world.questOpen(am) && NPCS[world.questTaker(QUESTS[am].giver)] ? am : QUEST_IDS.find((q) => QUESTS[q].cat === 'main' && !QUESTS[q].repeat && world.questOpen(q) && NPCS[QUESTS[q].giver] && world.npcHere(QUESTS[q].giver)); // (2.6.3) the tracker's next step first (a job's trial before the story: the line led to Wren while the tracker said the Second Job)
        const t = next ? guideTo(world, [{ map: NPCS[QUESTS[next].giver].map || 'town', npc: QUESTS[next].giver }]) : null;
        if (t && (t.gate || t.stone)) { dest = t.gate || t.stone; why = QUESTS[next].name; }
      }
      // (1.52.2) Ko Ko: "let her rest guide brings players to the wrong map, and does not say where to teleport in the
      // waygate". With a quest whose boss the hero is not ready for, the trail leads to a map to grow on instead; the
      // label called that "your quest", and this window said nothing. Both now say which it is and why; and a quest's
      // leg that stops short of its map says where it goes on to.
      let head = 'Your quest leads to', onward = '';
      if (dest) {
        const q = (hud.trailQuests || []).find((x) => QUESTS[x] && QUESTS[x].name === why), last = q ? (questWants(world, q) || []).map((x) => x.map).find((m) => m && MAPS[m]) : null;
        if (last && last !== dest) onward = `then on foot to ${MAPS[last].name}`;
      } else if (hud.trailTrain && MAPS[hud.trailTrain]) {
        const t = guideTo(world, [{ map: hud.trailTrain }]);
        if (t && (t.gate || t.stone)) {
          dest = t.gate || t.stone; head = 'To grow stronger:';
          const held = (hud.trailQuests || []).find((x) => QUESTS[x] && notReadyWhy(world, x));
          why = held ? `${QUESTS[held].name} waits: ${String(notReadyWhy(world, held)).replace(/^Recommended /, 'it asks for ')}` : 'nothing to follow yet';
          if (dest !== hud.trailTrain) onward = `then on foot to ${MAPS[hud.trailTrain].name}`;
        }
      }
      if (dest && MAPS[dest] && dest !== world.map.id) {
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'travel-guide';
        go.innerHTML = `<span class="tg-mark">◆</span><span class="tg-text"><b>${head} ${esc(MAPS[dest].name)}</b><small>${why ? esc(why) + ' · ' : ''}${onward ? esc(onward) + ' · ' : ''}click to travel there now</small></span>`;
        go.addEventListener('click', () => { setMode('play'); applyNow({ type: 'travel', to: dest }); });
        ($('travel-guide-slot') || here).appendChild(go);
      }
    }
    $('travel-eyebrow').textContent = travelStone != null ? 'Waystone' : waygateName(world.map.id);
    $('travel-desc').textContent = travelStone != null
      ? (world.party || (net && net.role === 'client') ? 'Jump to another waystone on this map (just you), or take the whole party to another map.' : 'Jump to another waystone on this map, or travel to another map.')
      : MAPS[world.map.id] && MAPS[world.map.id].lacuna
        ? "Lacuna's Waygate opens on Lacuna first. Haven and Votum are a tab away. ◆ marks a map one of your quests needs you on."
        : CONFIG.WAY_TOWNS ? 'Each dot is a map. Point at one for its enemies and their levels. The Waygate and the waystones take you to towns you have walked into (click one); everything else is reached on foot, through the portals. ◆ marks a map one of your quests needs you on.'
          : 'Each dot is a map. Point at one for its enemies and their levels; click any map you have walked into to go there at once. A map you have never been to is reached on foot, through the portals. ◆ marks a map one of your quests needs you on.'; // (15 Dec) teleporting to fields again
    if (stones.length) {
      const h = document.createElement('p');
      h.className = 'travel-sub';
      h.textContent = 'On this map';
      here.appendChild(h);
      stones.forEach((ws, i) => {
        if (i === travelStone) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'travel-row fit';
        btn.innerHTML = `<b>${esc(ws.name)}</b><span>${i === 0 ? 'By the way in, where fallen friends wake up' : 'On the far side of the map'}</span>`;
        btn.addEventListener('click', () => {
          setMode('play');
          applyNow({ type: 'warp', to: i });
        });
        here.appendChild(btn);
      });
      const h2 = document.createElement('p');
      h2.className = 'travel-sub';
      h2.textContent = 'Other maps';
      here.appendChild(h2);
      if (world.map.id !== 'town') {
        const home = document.createElement('button');
        home.type = 'button';
        home.className = 'travel-row';
        home.dataset.map = 'town';
        home.innerHTML = '<b>Haven</b><span>Back to town: heal, shop, and the Waygate</span>';
        markQuestRow(home, 'town', questMapsNow()); // (1.13.8) quests to hand in there
        home.addEventListener('click', () => {
          setMode('play');
          applyNow({ type: 'travel', to: 'town' });
        });
        here.appendChild(home);
      }
    }
    if (travelStone == null && world.map.safe) {
      // (1.12.6) the world tier and the Echo Rift are the world below's: in its tab
      const before = here.children.length;
      renderEndgame(here);
      [...here.children].slice(before).forEach((c) => { if (!c.classList.contains('tier-block')) c.dataset.region = 'world'; }); // (1.12.9) difficulty above every tab
    }
    if (MAPS[world.map.id] && MAPS[world.map.id].lacuna && travelStone == null) {
      // (1.7) from Lacuna's Waygate: home to Haven
      const hv = document.createElement('button');
      hv.type = 'button';
      hv.className = 'travel-row fit';
      hv.dataset.map = 'town';
      hv.innerHTML = '<b>Haven</b><span>Home, through the crack: friends, the shops, the board</span>';
      hv.addEventListener('click', () => {
        setMode('play');
        applyNow({ type: 'travel', to: 'town' });
      });
      here.appendChild(hv);
    }
    if (!caelumStone && world.map.id !== KEEP.map && world.keepOpen && world.keepOpen()) {
      // (0.80) the Wishkeep: the account's, by the Waygate, once any class has beaten the Quiet
      const kb = document.createElement('button');
      kb.type = 'button';
      kb.className = 'travel-row fit keep-row';
      kb.dataset.map = KEEP.map;
      const k = world.player.keep;
      kb.innerHTML = `<b>The Wishkeep</b><span class="lv">${k ? `Tier ${KEEP.tiers[k.tier].numeral}` : 'New'}</span><span>${k ? `${k.wishes.filter((w) => w.done).length ? 'Wishes answered and waiting · ' : ''}${MAPS[KEEP.map].blurb}` : 'Someone has lit a fire for you. Go and see'}</span>`;
      kb.addEventListener('click', () => {
        setMode('play');
        applyNow({ type: 'travel', to: KEEP.map });
      });
      here.prepend(kb);
    } else if (world.map.id === KEEP.map) {
      const home = document.createElement('button');
      home.type = 'button';
      home.className = 'travel-row';
      home.dataset.map = 'town';
      home.innerHTML = '<b>Haven</b><span>Back to town: friends, the shops, the board</span>';
      home.addEventListener('click', () => {
        setMode('play');
        applyNow({ type: 'travel', to: 'town' });
      });
      here.prepend(home);
    }
    if (world.map.id !== 'verge' && ((world.keepOpen && world.keepOpen()) || caelumStone)) {
      // (0.99.10) the Verge by the Waygate (arriving in its middle), once the keep is open
      const vb = document.createElement('button');
      vb.type = 'button';
      vb.className = 'travel-row fit';
      vb.dataset.map = 'verge';
      vb.innerHTML = `<b>The Verge</b><span>${MAPS.verge.blurb}</span>`;
      vb.addEventListener('click', () => {
        setMode('play');
        applyNow({ type: 'travel', to: 'verge' });
      });
      here.appendChild(vb);
    }
    if (caelumStone) return; // (1.9.23) Caelum's own maps are in their panel below
    const qm = questMapsNow();
    renderAtlas(list, qm); // (1.88) Votum as a map: its regions, and each region's maps as dots
    renderLacuna(list, qm); // (1.7) Chapter 2
  }

  /** (1.7) Chapter 2: Lacuna's maps, once the crack has opened ((2.17.0) after the Deep), on their own row of the Waygate. */
  function renderLacuna(list, qm = questMapsNow()) {
    const p = world.player;
    if (!world.lacunaOpen(p)) return;
    const head = document.createElement('p');
    head.className = 'travel-sub';
    head.textContent = 'Lacuna · Chapter 2';
    head.dataset.region = 'lacuna';
    list.appendChild(head);
    const rows = [];
    for (const id of MAP_IDS) {
      const m = MAPS[id];
      if (!m.lacuna || m.lairOf || id === world.map.id) continue;
      const bLocked = m.beyond && (!world.beyondOpen(p) || (p.beyond || 0) < m.beyond); // (1.8) Beyond's contracts
      if (m.beyond && !world.beyondOpen(p)) continue;
      const gateL = !MAPS[world.map.id].lacuna ? gateLack(world, 'lacuna', p) : null; // (1.47) from outside Lacuna: this hero's own level and power
      const locked = (m.unlock && world.questState(m.unlock) !== 'done') || bLocked || !!gateL;
      const known = id === 'glade' || m.bossOnly || m.act2 || !!qm[id] || (world.mapKnown ? world.mapKnown(id) : p.visited.includes(id)); // (1.10) Act II's maps are reached by the Waygate; (1.13.8) any map a quest of yours needs
      if (m.unlock && locked && !world.questState(m.unlock)) continue; // (the Tear: unseen until the Telling Glass is on its way)
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'travel-row' + (known && !locked ? ' fit' : '');
      btn.dataset.map = id;
      btn.disabled = !known || locked;
      btn.innerHTML = `<b>${known ? m.name : '???'}</b><span class="lv">${m.safe ? 'Safe' : m.beyond ? `Level ${m.level}` : myTier() === NIGHTMARE_TIER ? 'Nightmare' : tierLabel(MAX_TIER)}</span><span>${gateL ? `Not yet: ${[gateL.level ? `level ${gateL.level}` : '', gateL.cp ? `Combat Power ${gateL.cp.toLocaleString()} (you have ${Math.round(gateL.have).toLocaleString()})` : ''].filter(Boolean).join(' and ')}` : bLocked ? `Reach level ${m.level} first` : locked ? `Finish ${QUESTS[m.unlock].name} first` : known ? m.blurb + (m.boss ? ' · a boss waits here' : '') : 'Not found yet: walk there through the portals'}</span>`;
      btn.addEventListener('click', () => {
        setMode('play');
        applyNow({ type: 'travel', to: id });
      });
      btn.dataset.region = 'lacuna';
      if (known && !locked) markQuestRow(btn, id, qm);
      rows.push(btn);
    }
    // (1.12.6) safe towns first (Sunmere is home here), then the maps your quests need, then the rest in story order
    const towns = rows.filter((b) => b.querySelector('.lv').textContent === 'Safe' && !b.dataset.quest);
    for (const b of questRowsFirst(rows.filter((b) => !towns.includes(b)))) towns.push(b);
    for (const b of towns) list.appendChild(b);
  }

  /** (1.0) A crossing on the Verge: only where it goes (the Deep's Depths, or Caelum's maps). */
  function renderCrossing(kind) {
    $('travel-here').innerHTML = '';
    $('travel-list').innerHTML = '';
    $('travel-deep').innerHTML = '';
    $('travel-eyebrow').textContent = kind === 'deep' ? 'The Way Down' : 'The Way Up';
    $('travel-desc').textContent = kind === 'deep' ? 'Down through the rock, past the Starwell, to the Deep.' : 'Up the white stair, past the Starwell, to Caelum.';
    if (kind === 'deep') renderDeep();
    else renderCaelum();
    if (!$('travel-deep').children.length) {
      const p = document.createElement('p');
      p.className = 'setting-desc';
      p.textContent = kind === 'deep' ? 'The way down is shut to you: the Deep opens after the Starwell, through rebirth.' : 'The way up is shut to you: Caelum opens with the quest More Than One Life.';
      $('travel-deep').appendChild(p);
    }
  }

  /**
   * (1.0) The crack in the air on the Verge. Lacuna is through it (docs/design/chapter-2.md). (1.5) Once the account
   * has beaten all four of the Granted, it lets you through: the hero falls into the other side and wakes there with
   * almost nothing (docs/design/lacuna-launch.md), and comes back the same way.
   */
  /** (1.47) What a gate asks and what this hero has, each line marked met or not: shown before any button. */
  function needList(lack, G, p) {
    if (!G) return '';
    const rows = [[`Level ${G.level}`, p.level >= G.level, `you are level ${p.level}`]];
    if (G.cp > 0) rows.push([`Combat Power ${G.cp.toLocaleString()}`, !(lack && lack.cp), lack ? `you have ${Math.round(lack.have).toLocaleString()}` : '']);
    return `<ul class="need-list${lack ? ' short' : ''}" aria-label="What this door asks of this hero">${rows.map(([what, ok, has]) => `<li class="${ok ? 'met' : 'unmet'}"><i aria-hidden="true">${ok ? '\u2713' : '\u2715'}</i> ${what}${ok ? '' : ` <small>(${has || 'not yet'})</small>`}</li>`).join('')}</ul>${lack ? '<p class="need-note">Another hero\'s strength does not carry this one through.</p>' : ''}`;
  }
  function renderCrack() {
    const p = world.player;
    const granted = world.lacunaOpen(p); // (2.17.0) open once the Stillness has fallen to the account (it was all four Granted)
    $('talk-role').textContent = 'The Verge';
    $('talk-name').textContent = 'A crack in the air';
    $('talk-keys').classList.add('hidden');
    $('talk-quests').innerHTML = '';
    $('talk-line').textContent = granted
      ? 'Since the Deep went quiet, the crack has widened. Light comes through it: sunlight, from a sky that is not this one, and the sound of a market. It hums, and this time it does not push you back.'
      : 'A thin crack hangs in the air, taller than a door, its edges bright. It hums when you come close and pushes you gently back. Something is on the other side.';
    if (!granted) {
      // (1.52) Ko Ko: "unlock conditions for locked maps should always be stated, even if the conditions are not met, with a
      // gray button to indicate the player can't click to enter the new map. (e.g the crack in the air)"
      const lackL = gateLack(world, 'lacuna', p);
      $('talk-quests').innerHTML = `<div class="crack-go"><p>What is beyond it cannot be reached yet.</p>
        <ul class="need-list short" aria-label="What opens the crack"><li class="unmet"><i aria-hidden="true">\u2715</i> Beat the Stillness at the bottom of the Deep, with any hero of your account</li></ul>
        ${needList(lackL, GATES.lacuna, p)}
        <button type="button" class="primary" disabled aria-disabled="true">The crack is shut</button></div>`;
      return;
    }
    const lack = gateLack(world, 'lacuna', p); // (1.47) Ko Ko: "If players do not meet requirement, say so at the start (make the button clearly not ready)"
    if (lack) $('talk-line').textContent = 'Since the Deep went quiet, the crack has widened, and light comes through it. For the others of your account it stands open. It still pushes this hero gently back: not strong enough yet.';
    // (1.7) Chapter 2: the crack opens into Lacuna, in this game (the Tear Glade), for the whole party
    const box = $('talk-quests');
    box.innerHTML = `<div class="crack-go"><p>Through it is <b>Lacuna</b>, another world. Whoever goes through wakes in a glade with a fog where their memories should be. Their strength comes with them. Their name does not.</p>
      <p>Chapter 2 begins on the other side.</p>
      ${needList(lack, GATES.lacuna, p)}
      <button type="button" class="primary" id="crack-go" ${lack ? 'disabled aria-disabled="true"' : ''}>${lack ? 'This hero cannot go through yet' : 'Step through'}</button></div>`;
    if (!lack) $('crack-go').addEventListener('click', () => throughTheCrack());
  }
  /** (1.5) Into Lacuna: saved here first, then the loading screen while the other side opens. */
  function throughTheCrack() {
    sfx.eternal();
    setMode('play');
    applyNow({ type: 'travel', to: 'glade' }); // (1.7) Lacuna, Chapter 2: in this game now (lacuna.html is frozen)
  }

  // ------------------------------------------------- story: people, signs, journal
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function rewardText(id) {
    const r = world.questReward(id);
    const parts = [];
    if (r.item !== null) parts.push(`<span style="color:${RARITIES[r.item].color}">${RARITIES[r.item].name} ${r.slot ? (r.slot === 'weapon' ? 'weapon' : r.slot) : 'gear'}</span>`);
    if (r.exp) parts.push(`${r.exp.toLocaleString()} EXP`);
    if (r.gold) parts.push(`${r.gold.toLocaleString()} gold`);
    if (r.scrap) parts.push(`${r.scrap} scrap`);
    if (r.keys) parts.push(`${r.keys} Warden key${r.keys > 1 ? 's' : ''}`);
    if (r.tickets) parts.push(`${r.tickets} starglass shard${r.tickets > 1 ? 's' : ''}`);
    if (r.skill) parts.push(`${r.skill} skill shard${r.skill === 1 ? '' : 's'}`); // (1.28)
    if (r.fragments) parts.push(`<span style="color:${RARITIES[6].color}">${r.fragments} Immortal Fragments</span>`);
    if (r.dust) parts.push(`${r.dust} Wishdust`);
    if (QUESTS[id] && QUESTS[id].reward && QUESTS[id].reward.skein) parts.push(`${QUESTS[id].reward.skein} Skeins`); // (1.10)
    if (QUESTS[id] && QUESTS[id].reward && QUESTS[id].reward.thread) parts.push('a Thread');
    if (QUESTS[id] && QUESTS[id].reward && QUESTS[id].reward.job2) parts.unshift('<span style="color:#e0b040">Second Job: you choose your subclass</span>'); // (1.98)
    if (QUESTS[id] && QUESTS[id].reward && QUESTS[id].reward.job3) parts.unshift('<span style="color:#e0b040">Third Job: X and C, both at once</span>');
    const q = QUESTS[id];
    if (q.reward.unique && q.reward.unique[world.cls]) parts.push(`<span style="color:${RARITIES[6].color}">Edric's Sword (unique)</span>`);
    if (r.ember) parts.push(`<span style="color:#ff8a4a">+${r.ember} Ember, kept through every rebirth</span>`);
    if (q.reward.keepsake) parts.push(`<span style="color:${RARITIES[6].color}">Edric's Colours: a keepsake ring in its own slot, always your level, kept through rebirth</span>`);
    if (q.reward.glow) parts.push(`${GLOWS[q.reward.glow].name} weapon glow`);
    if (id === 'scarf2') parts.push('a keepsake, maybe');
    return parts.join(' · ');
  }

  /** The travelling merchant's wares (0.31), in the conversation panel. */
  function renderMerchant() {
    const mc = world.merchant;
    const p = world.player;
    $('talk-role').textContent = 'Wanders the roads';
    $('talk-name').textContent = 'Travelling Merchant';
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-keys').classList.add('hidden');
    if (!mc) {
      $('talk-line').textContent = 'He has packed up and gone.';
      return;
    }
    $('talk-line').textContent = talkNote || `"Wishes, mostly. Other people's. Don't ask what's in the bag; that's what you're paying for." (Leaves in ${Math.ceil(mc.left / 60)} minute${mc.left > 60 ? 's' : ''}. You have ${p.gold} gold and ${p.tickets} shard${p.tickets === 1 ? '' : 's'}.)`;
    const me = net ? net.pid : world.cur.pid;
    if (p.merchantCd > 0 && p.merchantId !== mc.id && mc.id != null) {
      const w = document.createElement('p');
      w.className = 'setting-desc';
      w.textContent = `You bought from another merchant not long ago: you can buy here again in ${Math.ceil(p.merchantCd / 60)} minute${p.merchantCd > 60 ? 's' : ''}.`;
      list.appendChild(w);
    }
    mc.stock.forEach((s, i) => {
      s = Object.assign({}, s, { sold: !!(s.sold || (s.bought && s.bought[me])) });
      const el = document.createElement('div');
      el.className = 'quest' + (s.ware ? ' ware' : '') + (s.kind === 'fragment' || s.kind === 'immortal' ? ' ware-gold' : '');
      const price = s.gold ? `${s.gold.toLocaleString()} gold` : `${s.tickets} shard${s.tickets === 1 ? '' : 's'}`;
      el.innerHTML = `<h4>${esc(s.label)}<small>${price}</small></h4>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = s.sold ? 'ghost' : 'primary';
      btn.textContent = s.sold ? 'Sold' : `Buy · ${price}`;
      btn.disabled = s.sold || p.gold < s.gold || p.tickets < s.tickets;
      btn.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'buyMerchant', i }); });
      el.appendChild(btn);
      list.appendChild(el);
    });
  }

  /** The bounty board in Haven (0.33): three jobs, each worth Immortal Fragments and something more. */
  function rewardLine(r) {
    const parts = [`${r.fragments} Immortal Fragments`];
    if (r.tickets) parts.push(`${r.tickets} starglass shard${r.tickets > 1 ? 's' : ''}`);
    if (r.dust) parts.push(`${r.dust} Wishdust`);
    if (r.gold) parts.push(`${r.gold.toLocaleString()} gold`);
    if (r.sigil) parts.push('a Remnant Sigil');
    if (r.glass) parts.push('an Unwishing Glass');
    if (r.tearglass) parts.push(`${r.tearglass} Tearglass`); // (1.9.16)
    return parts.join(' · ');
  }
  // ---------------------------------------------------------------- the Wishkeep (0.80)
  const keepCost = (c) => `${c.faith.toLocaleString()} Faith${c.stone ? ` and ${c.stone} Wishstone` : ''}`;
  const keepHave = (k) => `<span class="keep-have">${k.faith.toLocaleString()} Faith · ${k.stone} Wishstone${k.sigils || k.nightMax ? ` · ${k.sigils} Sigils` : ''}</span>`;
  /** The wishes board: what the settlers want, and the reward for each. */
  function renderKeepBoard() {
    const p = world.player, k = p.keep;
    $('talk-role').textContent = 'What the keep is wishing for';
    $('talk-name').textContent = 'The Wishes';
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    if (!k) return ($('talk-line').textContent = 'Nobody has pinned anything here yet.');
    $('talk-line').innerHTML = talkNote ? esc(talkNote) : `Each note is in someone's hand. Answer one and the keep grows: Faith raises its tiers and halls, Wishstone builds them. ${keepHave(k)}`;
    k.wishes.forEach((w, i) => {
      const who = SETTLERS[w.who];
      const el = document.createElement('div');
      el.className = 'quest keep-wish' + (w.done ? ' ready' : '');
      const prog = w.kind === 'kill' ? `${w.n} / ${w.need}` : w.kind === 'offer' || w.kind === 'tell' ? '' : w.done ? '' : 'Not yet';
      el.innerHTML = `<h4>${esc(who.name)}<small>${esc(who.role)}</small></h4><p>"${esc(wishText(w))}"</p><div class="goal">${esc(wishGoal(w))}${prog ? ` · ${prog}` : ''}</div>${wishWhere(w) && wishWhere(w) !== w.mapName ? `<div class="where">Where: ${esc(wishWhere(w))}</div>` : ''}<div class="rewards">Answered: ${Math.round(w.reward.faith * world.keepMult())} Faith${w.reward.stone ? `, ${w.reward.stone} Wishstone` : ''}, and ${esc(who.name)} grows closer</div>`;
      const row = document.createElement('div');
      row.className = 'bounty-btns';
      const go = document.createElement('button');
      go.type = 'button';
      if (w.done) {
        go.className = 'primary';
        go.textContent = 'Answer it';
      } else if (w.kind === 'offer') {
        const have = w.what === 'fragment' ? (p.misc && p.misc.fragment) || 0 : p[w.what] || 0;
        go.className = 'primary no-quick';
        go.textContent = `Give it (you have ${have.toLocaleString()})`;
        go.disabled = have < w.need;
      } else if (w.kind === 'tell') {
        go.className = 'primary';
        go.textContent = 'Sit and listen';
      } else if (w.kind === 'tide') {
        go.className = 'ghost';
        go.textContent = world.tide && world.tide.state === 'on' ? 'The Tide is coming' : 'Call the night (at the Hearth)';
        go.disabled = true;
      } else {
        go.className = 'ghost';
        go.textContent = 'Out in the world';
        go.disabled = true;
      }
      go.addEventListener('click', () => {
        talkNote = '';
        applyNow({ type: 'keepAnswer', i });
      });
      row.appendChild(go);
      if (!w.done) {
        const sk = document.createElement('button');
        sk.type = 'button';
        sk.className = 'ghost';
        sk.textContent = `Ask for another · ${KEEP.skip} Faith`;
        sk.disabled = k.faith < KEEP.skip;
        sk.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'keepSkip', i }); });
        row.appendChild(sk);
      }
      el.appendChild(row);
      list.appendChild(el);
    });
  }

  // (0.81) small helpers for the keep's panels
  const keepBtn = (label, onClick, { primary = false, disabled = false, quick = false, title = '' } = {}) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = (primary ? 'primary' : 'ghost') + (quick ? '' : ' no-quick') + ' tiny';
    b.textContent = label;
    b.disabled = disabled;
    if (title) b.title = title;
    b.addEventListener('click', () => {
      talkNote = '';
      onClick();
    });
    return b;
  };
  const keepCard = (title, small, html = '') => {
    const el = document.createElement('div');
    el.className = 'quest';
    el.innerHTML = `<h4>${title}${small ? `<small>${small}</small>` : ''}</h4>${html}`;
    return el;
  };
  const troopLine = (t) => {
    const k = world.player.keep;
    const st = troopStats(t, k && k.armory);
    const R = RARITIES[t.rar || 0];
    const worn = heroWorn(t, k && k.armory);
    const pips = HERO_SLOTS.map((sl) => (worn[sl] ? `<i class="hg-pip" style="background:${RARITIES[worn[sl].r].color}" title="${HERO_SLOT_NAMES[sl]}: ${esc(worn[sl].name)}"></i>` : `<i class="hg-pip empty" title="${HERO_SLOT_NAMES[sl]}: empty"></i>`)).join('');
    return `<b style="color:${R.color}">${esc(t.name)}</b> <small style="color:${R.color}">${HERO_RARITY.names[t.rar || 0]}</small> · ${CLASSES[t.cls].name} · level ${t.lvl} · arms ${t.gear} · ${st.hp.toLocaleString()} health, ${st.dmg.toLocaleString()} damage${(t.skills || []).some(Boolean) ? ` · ${(t.skills || []).filter(Boolean).map((sk) => esc(SKILLS[sk].name)).join(', ')}` : ''}${troopSupport(t) ? ' <small class="hg-heal">healer</small>' : ''} <span class="hg-pips">${pips}</span>`;
  };
  const hallNote = (cls) => {
    const k = world.player.keep;
    if (!world.keepRecord().halls.includes(cls)) return `Shut: it opens once a ${CLASSES[cls].name} on your account has beaten the Quiet.`;
    if (world.wrecked(cls)) return 'Wrecked in a Tide: mend it at the Hearth (Wishstone) to use it again.';
    if (!(k.halls[cls] >= 1)) return 'Derelict: raise it to level 1 below to put it to work.';
    return '';
  };

  /** (0.82.1) The Mine or the Fields: what it makes, who works it, and raising it. */
  /** (0.92) The Seraph's plinth: raise it, lay Faith at its feet, take it up. */
  function renderSeraph() {
    const k = world.player.keep, s = k && k.statue;
    $('talk-role').textContent = 'By the Hearth';
    $('talk-name').textContent = STATUE.name;
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    if (!k) return ($('talk-line').textContent = 'An empty plinth.');
    if (!s) {
      $('talk-line').innerHTML = talkNote ? esc(talkNote) : `An empty plinth of white stone. The faithful say an angel should stand here, and that they could carve one, if the keep were known to hold back the deep nights. ${keepHave(k)}`;
      const c = STATUE.raise;
      const ready = (k.nightMax || 0) >= STATUE.needNight;
      const card = keepCard('Raise the Seraph', ready ? `${keepCost(c)} and ${c.sigils} Sigils` : `once Night ${STATUE.needNight} is held (best so far: ${k.nightMax || 0})`, `<p>An angel of stone for the whole account. <b>Possess</b> it (<kbd>Y</kbd>) anywhere in your keep, at any time, a night or a raid included, with no Faith and no time limit, and fight over your shoulder with its own skills: <b>Dawnlance</b> (<kbd>Q</kbd>), <b>Wingbeat</b> (<kbd>E</kbd>, which also mends your heroes), <b>Glide</b> (<kbd>Shift</kbd>) and <b>Descent</b> (<kbd>R</kbd>, from level 5).</p><p class="setting-desc">It is as strong as the Night its level matches, and it starts ${STATUE.startBelow} levels below your best Night. It grows from what it fells, from the nights it fights in, and from Faith laid at its feet, never past your best Night. Felled, it is stone for ${STATUE.rest} seconds.</p>`);
      card.appendChild(keepBtn(ready ? `Raise it · ${keepCost(c)}, ${c.sigils} Sigils` : `Hold Night ${STATUE.needNight} first`, () => applyNow({ type: 'keepStatue' }), { primary: true, disabled: !ready || k.faith < c.faith || k.stone < c.stone || k.sigils < c.sigils }));
      list.appendChild(card);
      return;
    }
    const cap = statueCap(k), need = STATUE.need(s.lvl);
    const pos = !!world.player.possess;
    $('talk-line').innerHTML = talkNote ? esc(talkNote) : `${s.rest > 0 ? `Only stone for now: it wakes in ${Math.ceil(s.rest)} seconds.` : 'White stone, warm to the touch. The faithful leave candles at its feet.'} ${keepHave(k)}`;
    const card = keepCard(`The Seraph, level ${s.lvl}`, s.lvl >= cap ? `as high as your best Night (${cap})` : `${s.xp} of ${need} toward level ${s.lvl + 1} · up to ${cap}`, `<p>A match for <b>Night ${s.lvl}</b>. It has fought in ${s.nights} night${s.nights === 1 ? '' : 's'} and raid${s.nights === 1 ? '' : 's'}${s.fells ? ` and been felled ${s.fells} time${s.fells === 1 ? '' : 's'}` : ''}.${s.hp < 1 ? ` Its stone is ${Math.round(s.hp * 100)}% whole (it mends by itself).` : ''}</p><p class="setting-desc">It grows from what it fells (less on Nights more than two below its level) and from every night or raid it fights in and holds. <kbd>Y</kbd> takes it up anywhere in your keep, and leaves it again.</p>`);
    card.appendChild(keepBtn(pos ? 'Leave the Seraph (Y)' : s.rest > 0 ? `Stone for ${Math.ceil(s.rest)}s` : 'Possess it (Y)', () => {
      setMode('play');
      input.togglePossess();
    }, { primary: true, disabled: !pos && s.rest > 0 }));
    if (s.lvl < cap) {
      const o = STATUE.offer(s.lvl);
      card.appendChild(keepBtn(`Lay Faith at its feet · ${o.faith.toLocaleString()} Faith → a quarter of a level`, () => applyNow({ type: 'keepOffer', n: 1 }), { disabled: k.faith < o.faith }));
      const toNext = Math.ceil((need - s.xp) / (need * STATUE.offerShare));
      if (toNext > 1) card.appendChild(keepBtn(`To level ${s.lvl + 1} · ${(toNext * o.faith).toLocaleString()} Faith`, () => applyNow({ type: 'keepOffer', n: toNext }), { disabled: k.faith < toNext * o.faith }));
    }
    list.appendChild(card);
    // (0.98) its rarity: an offering raises it once its level reaches the gate; Eternal is won in the trial
    {
      const t = s.tier || 0, T = STATUE_TIERS[t], N = STATUE_TIERS[t + 1];
      const col = RARITIES[Math.min(t, RARITIES.length - 1)].color;
      const opens = N ? ['q', 'w', 'e', 'r'].flatMap((c) => Object.values(STATUE_SKILLS[c]).filter((d) => d.tier === t + 1).map((d) => d.name)) : [];
      const tc = keepCard(`Rarity: <span style="color:${col}">${T.name}</span>`, N ? (N.trial ? `Eternal: win the trial` : `next: ${N.name} at level ${N.lvl}`) : 'as high as it goes', `<p>Its blows land and its stone stands <b>${T.mult}×</b> as hard as a Common Seraph's.${N ? ` <span style="color:${RARITIES[Math.min(t + 1, RARITIES.length - 1)].color}">${N.name}</span>: <b>${N.mult}×</b>${opens.length ? `, and it learns <b>${opens.join(', ')}</b>` : ''}.` : ''}</p>`);
      if (N && !N.trial) {
        const c = N.cost, ok = s.lvl >= N.lvl && k.faith >= c.faith && k.stone >= c.stone && (k.sigils || 0) >= c.sigils;
        tc.appendChild(keepBtn(s.lvl < N.lvl ? `${N.name} opens at level ${N.lvl}` : `Raise it to ${N.name} · ${c.faith.toLocaleString()} Faith, ${c.stone.toLocaleString()} Wishstone, ${c.sigils} Sigils`, () => applyNow({ type: 'keepStatueTier' }), { primary: s.lvl >= N.lvl, disabled: !ok }));
      } else if (N && N.trial) {
        const open = s.lvl >= TRIAL.lvl;
        tc.insertAdjacentHTML('beforeend', `<p class="setting-desc"><b>The Eternal trial.</b> The Seraph alone, against <b>Omnividens, the All-Seeing Truth</b>: a great eye from the far sky in a wheel of lesser ones. Its stares fall where you stand and where you are going, its gaze burns a line along the ground, it closes round itself in a burst when you are close, and its Vigils swoop at you (each one you put out mends 5% of your stone). It mends nothing else. Win, and the Seraph is <b style="color:${RARITIES[7].color}">Eternal</b> (<b>${N.mult}×</b>), and learns <b>Ascension</b>.</p>`);
        const busy = world.tide && world.tide.state === 'on';
        tc.appendChild(keepBtn(world.eternalTrial ? 'The trial is on' : !open ? `Opens at level ${TRIAL.lvl}` : busy ? 'Not during a night' : 'Face the Eternal trial', () => { setMode('play'); applyNow({ type: 'keepTrial' }); }, { primary: open, disabled: !open || busy || !!world.eternalTrial || s.rest > 0 }));
      }
      list.appendChild(tc);
    }
    // (0.94) its skills: one for each key, chosen here from those its level has opened
    const KEYS = { q: 'Q', w: 'E', e: 'Shift', r: 'R' };
    const chosen = statueKit(s);
    const kit = keepCard('Its skills', 'more open as it grows', '<p class="setting-desc">One skill for each key, over your shoulder. Swap them here whenever you like.</p>');
    for (const c of ['q', 'w', 'e', 'r']) {
      for (const id of Object.keys(STATUE_SKILLS[c])) {
        const d = STATUE_SKILLS[c][id];
        const on = chosen[c].seraphSkill === id, open = statueSkillOpen(s, d);
        const tierLock = d.tier && (s.tier || 0) < d.tier ? STATUE_TIERS[d.tier].name : null;
        const row = document.createElement('div');
        row.className = 'keep-troop' + (open ? '' : ' locked');
        row.innerHTML = `<span><span class="seraph-ico">${svg(d.icon)}</span><kbd>${KEYS[c]}</kbd> <b${d.tier ? ` style="color:${RARITIES[Math.min(d.tier, RARITIES.length - 1)].color}"` : ''}>${esc(d.name)}</b>${d.wind ? ` <i>(gathers ${d.wind}s)</i>` : ''}${open ? '' : tierLock ? ` <i>· opens at ${tierLock}</i>` : ` <i>· opens at level ${d.lvl}</i>`}<br><small>${esc(d.desc)}</small></span>`;
        row.appendChild(keepBtn(on ? 'In use' : open ? 'Use' : tierLock || `Level ${d.lvl}`, () => applyNow({ type: 'keepStatueSkill', slot: c, id }), { primary: on, disabled: on || !open }));
        kit.appendChild(row);
      }
    }
    kit.insertAdjacentHTML('beforeend', '<p class="setting-desc"><b>Strike</b> (left click: a bolt of holy light from its prayer, seeking the foe you aim at, 22 m) and <b>roll</b> (double-tap a direction) are always its own.</p>');
    list.appendChild(kit);
  }
  function renderKeepWorks(id) {
    const k = world.player.keep, W = WORKS[id];
    $('talk-role').textContent = W.kind === 'mine' ? 'Under the keep' : 'Beyond the halls';
    $('talk-name').textContent = W.name;
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    if (!k) return ($('talk-line').textContent = 'Nobody to work it yet.');
    const lvl = k.works[id] || 0, hands = workHands(k);
    const rate = lvl ? W.rate(lvl, hands) : 0;
    $('talk-line').innerHTML = talkNote ? esc(talkNote) : `${esc(W.desc)} ${keepHave(k)}`;
    const card = keepCard(lvl ? `${W.name}, level ${lvl} of ${W.max}` : `${W.name}: not yet built`, lvl ? `${Math.round(rate * 10) / 10} ${W.what} an hour` : '', `<p class="setting-desc">Worked between nights by your heroes (each one a hand, a quarter more for each step of rarity) and your settlers (half a hand each): ${hands.toFixed(1)} hands now. It pays while you are here, a minute at a time, and while you are away (up to ${KEEP.produce.capHours} hours banked).</p>`);
    if (lvl < W.max) {
      const c = W.cost(lvl + 1);
      const next = W.rate(lvl + 1, hands);
      card.appendChild(keepBtn(`${lvl ? 'Raise it' : 'Build it'} · ${keepCost(c)} → ${Math.round(next * 10) / 10} ${W.what} an hour`, () => applyNow({ type: 'keepWork', id }), { primary: true, disabled: k.faith < c.faith || k.stone < (c.stone || 0) }));
    }
    list.appendChild(card);
    const r = keepRates(k, world.hallWorks('rogue'));
    list.appendChild(keepCard('All the keep makes', 'an hour', `<p>${Math.round(r.faith * 10) / 10} Faith (the Hearth's faithful ${KEEP.produce.base}, the Market, the fields) and ${Math.round(r.stone * 10) / 10} Wishstone (the mines). ${(() => { const st = keepStage(k); const next = WORK_IDS.find((w) => WORKS[w].stage > st); return next ? `As the keep grows to ${GROWTH.names[WORKS[next].stage]}, ${WORKS[next].name} opens.` : 'Every site the keep can hold is open.'; })()} The road pays a tithe too: a little Faith for every kill, and Faith and Wishstone for every boss.</p>`));
  }
  /** (0.82.1) A building's tier card: Common to Immortal once its hall is at its last level; (1.9.33) then Immortal +1 to +4, and Eternal. */
  function tierCard(id, list) {
    const k = world.player.keep;
    const t = k.btier[id] || 0;
    const ready = id === 'hearth' ? k.tier >= 3 : (k.halls[id] || 0) >= KEEP.hallMax;
    const R = buildTierInfo(t), N = t < BUILD_TIER.max ? buildTierInfo(t + 1) : null;
    const crown = id === 'hearth' ? (isKingdom(k) ? ` The Hearth is Eternal: this is ${esc(KINGDOM.name)}.` : ` Raise the Hearth to Eternal and the Wishkeep becomes a kingdom: the land grows, a castle rises, a wall goes round it, and it can hold ${KINGDOM.heroes} more heroes.`) : '';
    const card = keepCard(`Tier: <span style="color:${R.color}">${R.name}</span>`, ready ? (N ? `next: ${N.name}` : 'the last') : id === 'hearth' ? 'opens at keep tier III' : 'opens at its last level', `<p class="setting-desc">${t ? esc(BUILD_TIER.perk[id](t)) + ' ' : ''}Each tier makes it far sturdier (×${BUILD_TIER.hp[t]} health now) and its work stronger.${N ? ` Next: ${esc(BUILD_TIER.perk[id](t + 1))}` : ''}${t >= 6 && N ? ' Past Immortal it takes the Night\'s Sigils as well.' : ''}${crown}</p>`);
    if (ready && N) {
      const c = BUILD_TIER.cost(t + 1);
      const b = keepBtn(`Raise it to ${N.name} · ${keepCost(c)}${c.sigils ? `, ${c.sigils} Sigils` : ''}`, () => applyNow({ type: 'keepBuildTier', id }), { primary: true, disabled: k.faith < c.faith || k.stone < c.stone || (k.sigils || 0) < (c.sigils || 0) || (world.tide && world.tide.state === 'on') });
      b.style.borderColor = N.color;
      card.appendChild(b);
    }
    list.appendChild(card);
  }

  /** The Hearth: the keep's tier, its heroes, mending, its Altar (what the account has done), and the night. */
  function renderKeepHearth() {
    const p = world.player, k = p.keep;
    $('talk-role').textContent = 'The middle of everything';
    $('talk-name').textContent = 'The Hearth';
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    if (!k) return ($('talk-line').textContent = 'A fire, and nobody tending it yet.');
    const rec = world.keepRecord();
    const T = KEEP.tiers[k.tier], next = KEEP.tiers[k.tier + 1];
    const on = world.tide && world.tide.state === 'on';
    $('talk-line').innerHTML = talkNote ? esc(talkNote) : `Tier ${T.numeral}: ${esc(T.name)}. ${keepHave(k)}`;
    // (0.81.1) mending first when anything is hurt: what is hurt, what it costs, where Wishstone comes from
    const hurt = [];
    for (const b of BUILD_IDS) if (k.builds[b] != null) hurt.push(`${b === 'hearth' ? 'the Hearth' : HALLS[b].name} ${k.builds[b] <= 0 ? '(wrecked)' : `${Math.round((k.builds[b] / buildMax(b, k)) * 100)}%`}`);
    const need = world.keepRepairCost();
    if (need > 0) {
      const dark = world.wrecked('hearth');
      const fix = keepCard(dark ? 'The Hearth is dark: mend it' : 'Mend the keep', `${need} Wishstone for all of it`, `<p>${dark ? 'The last night put the fire out. <b>No night can be called until the Hearth is mended.</b> ' : ''}Hurt: ${hurt.join(', ')}. A wrecked hall does no work until it is mended.</p>
        <p class="setting-desc">Each Wishstone mends ${KEEP.repairPer} health, the Hearth first. You have ${k.stone}. Wishstone comes from answering wishes on the board, from every night the keep holds, and from the Market (it trades Faith for Wishstone once it is raised).</p>`);
      if (dark) fix.classList.add('urgent');
      const all = k.stone >= need;
      fix.appendChild(keepBtn(all ? `Mend everything · ${need} Wishstone` : k.stone > 0 ? `Mend what you can · ${k.stone} of ${need} Wishstone` : 'No Wishstone yet: answer wishes on the board', () => applyNow({ type: 'keepRepair' }), { primary: true, disabled: k.stone <= 0 || on }));
      list.appendChild(fix);
    }
    // the night
    // (0.82) the Night level
    const top = Math.min(NIGHT.max, (k.nightMax || 0) + 1);
    const lvl = Math.max(1, Math.min(top, k.night || keepNight || top)); // (0.99.4) the keep's own choice first
    const night = keepCard('Call the night', `Night ${lvl} · held up to ${k.nightMax || 0}`, `<p>Waves of the Unmade (three, four from Night 10, five from 20, six from 40) come from four ways in, for the keep's buildings. Your heroes fight them; you are the keep's god, not its soldier: in a Tide your <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> are miracles, paid in Faith (${MIRACLE_IDS.map((m) => `${MIRACLES[m].name} ${MIRACLES[m].faith}`).join(', ')}), and <kbd>R</kbd> <b>Incarnates</b> you (${INCARNATE.faith} Faith, once a minute): you gather aura where you aim for up to ${INCARNATE.chan} seconds, land in a blast that mends, shields and raises the heroes near, and fight beside them for ${INCARNATE.dur} seconds, seen over your shoulder as in an action game (<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move, the mouse looks and locks on to the enemy before you, hold the left button to strike (it, or the air where you aim), <kbd>Tab</kbd> for the next target, your skills on <kbd>Q</kbd> <kbd>E</kbd> <kbd>R</kbd> and your dash on <kbd>Shift</kbd>, a direction tapped twice to roll). Each Night level is stronger than the last and pays more: Faith, Wishstone, <b>Ascension Sigils</b> to raise your heroes' rarity, and <b>Hero gear</b> for the Armory, rarer the deeper you go (Immortal from Night 10). Hold one to open the next. A wrecked hall stops working until it is mended; if the Hearth goes dark, the night is lost.${k.blessings.length ? ` Blessed for it: ${k.blessings.map((b) => BLESSINGS[b].name).join(', ')}.` : ''}</p>`);
    const pick = document.createElement('div');
    pick.className = 'night-pick';
    const lvSel = document.createElement('select');
    for (let L = 1; L <= top; L++) lvSel.innerHTML += `<option value="${L}"${L === lvl ? ' selected' : ''}>Night ${L}${L > (k.nightMax || 0) ? ' (new)' : ''}</option>`;
    for (const o of lvSel.options) {
      const os = (k.stars || {})[o.value] || 0;
      if (os) o.textContent += ` ${'★'.repeat(((os & 1) ? 1 : 0) + ((os & 2) ? 1 : 0) + ((os & 4) ? 1 : 0))}`;
    }
    lvSel.addEventListener('change', () => {
      keepNight = Number(lvSel.value);
      applyNow({ type: 'keepNightPick', level: keepNight }); // (0.99.4) what holding N calls, too
      renderTalk();
    });
    const pw = NIGHT.power(lvl), R = NIGHT.reward(lvl);
    const info = document.createElement('span');
    info.className = 'setting-desc';
    info.innerHTML = `The Unmade ×${pw < 10 ? pw.toFixed(1) : Math.round(pw)} · ${KEEP.tide.perWave(k.tier) + NIGHT.extra(lvl)} a wave · held: ${Math.round((40 + 10 * k.tier) * world.keepMult() * R).toLocaleString()} Faith, ${Math.round((6 + 2 * k.tier) * R)} Wishstone, ${NIGHT.sigils(lvl)} Sigil${NIGHT.sigils(lvl) > 1 ? 's' : ''}, ${NIGHT.pieces(lvl)} piece${NIGHT.pieces(lvl) > 1 ? 's' : ''} of Hero gear`;
    pick.append(lvSel, info);
    night.appendChild(pick);
    // (0.84) what this Night brings: its omen, its stranger children, and its stars
    const oms = nightOmens(lvl); // (0.92) two on a deep Night
    const W = NIGHT.waves(lvl);
    const kinds = new Set();
    for (let w = 1; w <= W; w++) for (const f of Object.keys(tideSpecials(lvl, w, W))) kinds.add(f);
    const nst = (k.stars || {})[lvl] || 0;
    const star = (bit, what) => `<span class="night-star${nst & bit ? ' got' : ''}">${nst & bit ? '★' : '☆'} ${what}</span>`;
    const brief = document.createElement('div');
    brief.className = 'night-brief';
    // (0.86) raids
    const raidRow = document.createElement('div');
    raidRow.className = 'keep-troop';
    raidRow.innerHTML = `<span><b>Raids</b>: ${k.nightMax ? `smaller than a night (Night ${raidLevel(k)}, one wave), they come every ${RAID.every[0] / 60}–${RAID.every[1] / 60} minutes while you are here, and every ${RAID.awayEvery} hours you are away your heroes meet one alone. Each held pays about a third of a night, and sometimes Hero gear.` : 'once you have held a night, the Unmade will raid the keep now and then.'}${k.raids ? ` Held so far: ${k.raids}.` : ''}</span>`;
    raidRow.appendChild(keepBtn(k.raidsOn !== false ? 'Raids on' : 'Raids off', () => applyNow({ type: 'keepRaids', on: k.raidsOn === false }), { primary: k.raidsOn !== false, title: k.raidsOn !== false ? 'Turn raids off (in the keep and while away)' : 'Turn raids on' }));
    night.appendChild(raidRow);
    // (1.9.53) Keep going: the next Night called by itself after one is held, until a stop
    {
      const A = k.autoNight || { on: false, stop: 0, stars: 3 };
      const row = document.createElement('div');
      row.className = 'keep-troop auto-night';
      const top = Math.min(NIGHT.max, k.nightMax + 1);
      const stops = [0, ...[...new Set([top, top + 5, top + 10, 40, 50, 60, 75, 100].filter((n) => n > lvl && n <= NIGHT.max))].sort((a, b) => a - b)];
      row.innerHTML = `<span><b>Keep going</b>: when a Night is held, call the next one ${8} seconds later, by itself.
        <span class="an-opts">Stop after Night <select data-k="stop">${stops.map((n) => `<option value="${n}" ${A.stop === n ? 'selected' : ''}>${n ? n : `${NIGHT.max} (the last)`}</option>`).join('')}${A.stop && !stops.includes(A.stop) ? `<option value="${A.stop}" selected>${A.stop}</option>` : ''}</select>
        or if a Night is held with <select data-k="stars"><option value="3" ${A.stars === 3 ? 'selected' : ''}>fewer than 3 stars</option><option value="2" ${A.stars === 2 ? 'selected' : ''}>fewer than 2 stars</option><option value="0" ${A.stars === 0 ? 'selected' : ''}>any stars (never)</option></select>.
        A Night lost always stops it.</span></span>`;
      for (const sel of row.querySelectorAll('select')) sel.addEventListener('change', () => applyNow({ type: 'keepAutoNight', [sel.dataset.k]: Number(sel.value) }));
      row.appendChild(keepBtn(A.on ? 'Keep going: on' : 'Keep going: off', () => applyNow({ type: 'keepAutoNight', on: !A.on }), { primary: A.on, title: A.on ? 'Stop calling Nights by themselves' : 'Call each next Night by itself' }));
      night.appendChild(row);
    }
    const deepNote = lvl > NIGHT.deep ? `<p><b>A deep Night.</b> Past Night ${NIGHT.deep} the Unmade grow slowly but bring new kinds, two omens and (from 40) a sixth wave. Each Night held past ${NIGHT.deep} teaches the Lodge and the Bastion more: a level of training per three, a point of arming per four. Immortal gear won here is <b>Starforged</b>: a fifth stronger, with a fourth line.</p>` : '';
    brief.innerHTML = `${deepNote}${oms.map((om) => `<p><b class="omen">Omen: ${OMENS[om].name}</b> (+${Math.round(OMENS[om].pay * 100)}% pay). ${OMENS[om].desc}</p>`).join('')}${kinds.size ? `<p>${[...kinds].map((f) => `<b>${FOES[f].name}</b>: ${FOES[f].desc}`).join('<br>')}</p>` : ''}<p>${star(1, 'Hold the keep')} ${star(2, 'No hall wrecked')} ${star(4, 'No hero falls')}<br><small>Each star won for the first time pays ${NIGHT.starSigils(lvl)} Sigils; all three in one night, an extra piece of Hero gear.</small></p>`;
    night.appendChild(brief);
    night.appendChild(keepBtn(on ? 'The Tide is coming' : world.wrecked('hearth') ? 'Mend the Hearth first' : `Call Night ${lvl} (${k.troops.length} hero${k.troops.length === 1 ? '' : 'es'})`, () => {
      applyNow({ type: 'keepTide', level: lvl });
      setMode('play');
    }, { primary: true, disabled: on || world.wrecked('hearth') }));
    list.appendChild(night);
    // the heroes
    const cap = heroCapOf(k); // (1.9.33) a kingdom holds more
    const heroes = keepCard('Your heroes', `${k.troops.length} of ${cap} at tier ${T.numeral}`, `<p class="setting-desc">Few, and good. Arm them at the Bastion, train and teach them at the Lodge and the Observatory. A hero of a class comes from that class's hall, once it is open.</p>`);
    for (const t of k.troops) {
      const row = document.createElement('div');
      row.className = 'keep-troop';
      row.innerHTML = `<span>${troopLine(t)}</span>`;
      const to = (t.rar || 0) + 1;
      if (to <= HERO_RAR_MAX) {
        const c = HERO_RARITY.ascend(to);
        const can = k.faith >= c.faith && (k.sigils || 0) >= c.sigils;
        const b = keepBtn(`Ascend to ${HERO_RARITY.names[to]} · ${c.faith.toLocaleString()} Faith, ${c.sigils} Sigils`, () => applyNow({ type: 'keepAscend', id: t.id }), { primary: can, disabled: on || !can, title: `Health and damage ×${(HERO_RARITY.mult[to] / HERO_RARITY.mult[to - 1]).toFixed(2)}${HERO_RARITY.perk[to] ? '. ' + HERO_RARITY.perk[to] : ''}` });
        b.style.borderColor = RARITIES[to].color;
        row.appendChild(b);
      }
      row.appendChild(keepBtn('Send home', () => applyNow({ type: 'keepDismiss', id: t.id }), { disabled: on, title: 'They leave the keep (what was spent on them is not returned; their Hero gear goes back to the Armory)' }));
      heroes.appendChild(row);
    }
    if (k.troops.length < cap) {
      const cost = KEEP.recruit(k.troops.length);
      const row = document.createElement('div');
      row.className = 'keep-troop';
      row.innerHTML = `<span>A new hero: ${keepCost(cost)}</span>`;
      for (const cls of HALL_IDS) {
        const open = rec.halls.includes(cls);
        row.appendChild(keepBtn(CLASSES[cls].name, () => applyNow({ type: 'keepRecruit', cls }), { disabled: !open || on || k.faith < cost.faith, title: open ? `A ${CLASSES[cls].name.toLowerCase()} from ${HALLS[cls].name}` : `${HALLS[cls].name} is shut: master the ${CLASSES[cls].name} first` }));
      }
      heroes.appendChild(row);
    }
    if (k.troops.length) {
      const arm = keepBtn(`Open the Armory (${(k.armory || []).length} piece${(k.armory || []).length === 1 ? '' : 's'} of Hero gear)`, () => openArmory(), { primary: true, title: 'Hero gear: put it on your heroes, three pieces each' });
      heroes.appendChild(arm);
    }
    list.appendChild(heroes);
    // the tier
    if (next) {
      const tier = keepCard(`Raise the keep: tier ${next.numeral}`, esc(next.name), `<p>A bigger board (${next.board} wishes), more people come to live here, and room for ${KEEP.heroCap[k.tier + 1]} heroes.${k.tier + 1 >= 3 ? ' And a weapon glow of your own: Kept.' : ''} The nights grow stronger with it.</p><div class="rewards">Costs ${keepCost(next.cost)}</div>`);
      tier.appendChild(keepBtn(`Raise it · ${keepCost(next.cost)}`, () => applyNow({ type: 'keepTier' }), { primary: true, disabled: k.faith < next.cost.faith || k.stone < next.cost.stone }));
      list.appendChild(tier);
    }
    // (0.82.1) the Hearth's own tier, and how far the keep has grown
    tierCard('hearth', list);
    const st = keepStage(k), nextAt = GROWTH.at[st + 1];
    list.appendChild(keepCard(`The keep: ${esc(GROWTH.names[st])}`, `stage ${st + 1} of ${GROWTH.at.length}`, `<p class="setting-desc">The keep grows with what you spend on it (Faith, and Wishstone counted ten times): a wider ground, more cottages, more people. ${nextAt ? `${(k.spent || 0).toLocaleString()} of ${nextAt.toLocaleString()} spent toward ${esc(GROWTH.names[st + 1])}.` : 'It has grown as far as it can.'} The works out past the halls make Faith and Wishstone for you, and each stage opens another: ${WORK_IDS.map((w) => `<span${WORKS[w].stage > st ? ' style="opacity:0.55"' : ''}>${esc(WORKS[w].name)}${WORKS[w].stage > st ? ` (${esc(GROWTH.names[WORKS[w].stage])})` : (k.works[w] ? ` (level ${k.works[w]})` : ' (to build)')}</span>`).join(', ')}.</p>`));
    // (1.9.36) what the keep gives back to you: the Kingdom's Favour, the Royal Tribute, and a kingdom's regalia
    {
      const fav = keepFavour(k, world.cls), T = tributeOf(st), nt = st + 1 < GROWTH.names.length ? tributeOf(st + 1) : null;
      const pct = (v) => `+${Math.round(v * 100)}%`;
      const nextFav = st + 1 < FAVOUR.dmg.length ? `${GROWTH.names[st + 1]}: ${pct(FAVOUR.dmg[st + 1] + FAVOUR.hall * fav.hall)} damage, ${pct(FAVOUR.hp[st + 1])} health.` : 'As high as it goes.';
      const pay = (t) => [`${t.fragments} Immortal Fragments`, `${t.dust} Wishdust`, `${t.tickets} shard${t.tickets === 1 ? '' : 's'}`, t.sigils ? `${t.sigils} Ascension Sigil${t.sigils === 1 ? '' : 's'}` : '', t.immortal >= 1 ? `${t.immortal} Immortal${t.immortal === 1 ? '' : 's'}` : t.immortal > 0 ? `a ${Math.round(t.immortal * 100)}% chance of an Immortal` : '', t.essence ? `${t.essence} Eternity Essence` : ''].filter(Boolean).join(', ');
      const today = Math.floor(Date.now() / 86400000), taken = k.tributeDay === today;
      const king = isKingdom(k);
      const card = keepCard('The keep gives back', esc(GROWTH.names[st]), `<div class="favour"><div><b>${pct(fav.dmg)}</b><small>damage</small></div><div><b>${pct(fav.hp)}</b><small>health</small></div></div>
        <p class="setting-desc"><b>The Kingdom's Favour</b>, on every hero of yours: ${pct(FAVOUR.dmg[st])} damage and ${pct(FAVOUR.hp[st])} health for how far the keep has grown, and ${pct(FAVOUR.hall)} damage for each tier of your own class's hall (your ${esc(CLASSES[world.cls].name)}s' is tier ${fav.hall}: ${pct(FAVOUR.hall * fav.hall)}). Next, ${esc(nextFav)}</p>
        <p class="setting-desc"><b>The Royal Tribute</b>, once a day for your account: ${st ? esc(pay(T)) : 'nothing yet; the keep must grow to A Few Roofs first'}.${nt ? ` As ${esc(GROWTH.names[st + 1])}: ${esc(pay(nt))}.` : ''}</p>
        <p class="setting-desc"><b>A kingdom's keeper</b> (the Hearth raised to Eternal) earns the <b>Crownlight</b> weapon glow, the <b>Sovereign</b> title and the <b>Royal Crown</b>, a circlet of gold that floats over your head. The Wishkeep Entire earns the <b>Steward</b> title.</p>`);
      card.appendChild(keepBtn(taken ? 'Tribute taken today · back tomorrow' : st ? `Take the Royal Tribute` : 'No tribute yet', () => applyNow({ type: 'keepTribute' }), { primary: !taken && st > 0, disabled: taken || !st || !world.inKeep() }));
      if (king) card.appendChild(keepBtn(world.player.regalia ? 'Take off the Royal Crown' : 'Wear the Royal Crown', () => applyNow({ type: 'regalia', on: !world.player.regalia })));
      list.appendChild(card);
    }
    // the Altar: what the account has done
    const relic = (sl) => `<span class="relic${rec.relics.includes(sl) ? ' lit' : ''}" title="${rec.relics.includes(sl) ? `An Eternal ${SLOT_NAMES[sl].toLowerCase()}: ${RELIC_NAMES[sl]}` : `No Eternal ${SLOT_NAMES[sl].toLowerCase()} yet`}">${esc(RELIC_NAMES[sl].replace(/^the /, ''))}</span>`;
    const alt = keepCard('The Altar', 'what you have done, on every class', `<div class="relics">${SLOTS.map(relic).join('')}</div>
      <p class="setting-desc">${rec.relics.length} of 5 Eternal relics (each +${Math.round(KEEP.faithPerRelic * 100)}% Faith) · ${rec.halls.length} of 4 classes mastered (each opens its hall, and its heroes) · ${rec.echoes.length} of 4 Granted beaten (each sends an echo to stand behind your heroes: +10% damage in a Tide) · ${rec.wish.toLocaleString()} Wishborne levels.</p>
      <p class="setting-desc">Faith from each answered wish: ×${world.keepMult().toFixed(2)}. ${k.answered} wish${k.answered === 1 ? '' : 'es'} answered, ${k.tides} Tide${k.tides === 1 ? '' : 's'} held. The keep makes ${Math.round(keepRates(k, world.hallWorks('rogue')).faith)} Faith and ${Math.round(keepRates(k, world.hallWorks('rogue')).stone * 10) / 10} Wishstone an hour, here and away.</p>`);
    list.appendChild(alt);
  }

  /** A class's hall: shut until that class is mastered; raised with Faith and Wishstone; then its work. */
  function renderKeepHall(cls) {
    const k = world.player.keep, H = HALLS[cls];
    if (!H) return;
    $('talk-role').textContent = `${H.what}`;
    $('talk-name').textContent = H.name;
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    const open = world.keepRecord().halls.includes(cls);
    const lvl = (k && k.halls[cls]) || 0;
    const note = hallNote(cls);
    $('talk-line').innerHTML = talkNote ? esc(talkNote) : `${esc(H.per)} ${open ? `Level ${lvl} of ${KEEP.hallMax}.` : ''} ${note ? `<b>${esc(note)}</b>` : ''} ${k ? keepHave(k) : ''}`;
    if (!open || !k) return;
    if (lvl < KEEP.hallMax) {
      const c = KEEP.hallCost(lvl + 1);
      const up = keepCard(`Raise ${esc(H.name)} to level ${lvl + 1}`, '', `<div class="rewards">Costs ${keepCost(c)}</div>`);
      up.appendChild(keepBtn(`Raise it · ${keepCost(c)}`, () => applyNow({ type: 'keepHall', cls }), { primary: true, disabled: k.faith < c.faith || k.stone < c.stone }));
      list.appendChild(up);
    }
    if (lvl >= KEEP.hallMax) tierCard(cls, list); // (0.82.1)
    if (!world.hallWorks(cls)) return;
    const on = world.tide && world.tide.state === 'on';
    if (cls === 'warrior' && k.troops.length) list.appendChild(keepBtn(`Open the Armory: Hero gear (${(k.armory || []).length})`, () => openArmory(), { primary: true })); // (0.82)
    if (cls === 'warrior') {
      const max = KEEP.armMax(lvl, k.btier.warrior || 0, k.nightMax); // (0.92: deep Nights held raise it)
      const card = keepCard('Arm your heroes', `arms up to ${max}`, `<p class="setting-desc">Each point of arms (the Bastion's, apart from Hero gear): +${Math.round(KEEP.perGear * 100)}% health and damage. Every building in the keep is ${Math.round(KEEP.perBastionHp * lvl * 100)}% sturdier for the Bastion.</p>`);
      for (const t of k.troops) {
        const row = document.createElement('div');
        row.className = 'keep-troop';
        row.innerHTML = `<span>${troopLine(t)}</span>`;
        const c = KEEP.arm(t.gear);
        row.appendChild(keepBtn(t.gear >= max ? 'Fully armed' : `Arm · ${keepCost(c)}`, () => applyNow({ type: 'keepArm', id: t.id }), { primary: true, disabled: t.gear >= max || k.faith < c.faith || k.stone < c.stone }));
        card.appendChild(row);
      }
      if (!k.troops.length) card.innerHTML += '<p>No heroes yet: raise one at the Hearth.</p>';
      list.appendChild(card);
    }
    if (cls === 'archer' || cls === 'mage') {
      const school = cls === 'archer' ? 'phys' : 'magic';
      if (cls === 'archer') {
        const max = KEEP.trainMax(lvl, k.btier.archer || 0, k.nightMax); // (0.92: deep Nights held raise it)
        const card = keepCard('Train your heroes', `levels up to ${max}`, `<p class="setting-desc">Each level: +${Math.round(KEEP.perLvl * 100)}% health and damage.</p>`);
        for (const t of k.troops) {
          const row = document.createElement('div');
          row.className = 'keep-troop';
          row.innerHTML = `<span>${troopLine(t)}</span>`;
          const c = KEEP.train(t.lvl);
          row.appendChild(keepBtn(t.lvl >= max ? 'As far as the Lodge can take them' : `Train · ${keepCost(c)}`, () => applyNow({ type: 'keepTrain', id: t.id }), { primary: true, disabled: t.lvl >= max || k.faith < c.faith }));
          card.appendChild(row);
        }
        if (!k.troops.length) card.innerHTML += '<p>No heroes yet: raise one at the Hearth.</p>';
        list.appendChild(card);
      }
      const skills = SKILL_IDS.filter((sk) => SKILLS[sk].school === school);
      // (0.83) four skills to a hero: two physical (taught at the Lodge), two magic (the Observatory)
      const slots = [0, 1, 2, 3].filter((i) => skillSlotSchool(i) === school);
      const card = keepCard(school === 'phys' ? 'Physical skills' : 'Magic', `rank ${lvl} of 3 taught here`, `<p class="setting-desc">${skills.map((sk) => `<b>${SKILLS[sk].name}</b> (rank ${SKILLS[sk].rank}${SKILLS[sk].support ? ', a healer\'s' : ''}): ${esc(SKILLS[sk].desc)}`).join('<br>')}<br>Each hero knows two ${school === 'phys' ? 'physical skills' : 'magic skills'} (the second from level ${SKILL_SLOT2}); teaching one into a slot replaces what was there (${keepCost(KEEP.learn)}).${school === 'magic' ? ' A hero who knows Mend, Barrier or Radiance fights as a healer: they stay by whoever is hurt worst, and their own strikes mend.' : ''}</p>`);
      for (const t of k.troops) {
        const row = document.createElement('div');
        row.className = 'keep-troop';
        row.innerHTML = `<span>${troopLine(t)}</span>`;
        const pick = document.createElement('div');
        pick.className = 'keep-skills';
        row.appendChild(pick);
        for (const i of slots) {
          const sel = document.createElement('select');
          sel.className = 'keep-skill';
          const open = skillSlotOpen(t, i);
          const cur = (t.skills || [])[i];
          sel.innerHTML = `<option value="">${open ? (cur ? '' : 'Teach a skill…') : `Opens at level ${SKILL_SLOT2}`}</option>` + skills.map((sk) => `<option value="${sk}"${sk === cur ? ' selected' : ''}${lvl < SKILLS[sk].rank || (sk !== cur && (t.skills || []).includes(sk)) ? ' disabled' : ''}>${esc(SKILLS[sk].name)}${lvl < SKILLS[sk].rank ? ` (needs ${H.name} ${SKILLS[sk].rank})` : ''}</option>`).join('');
          sel.disabled = !open || k.faith < KEEP.learn.faith;
          sel.title = cur ? SKILLS[cur].desc : open ? `Teach a skill here (${KEEP.learn.faith} Faith)` : `A second ${school === 'phys' ? 'physical' : 'magic'} skill from level ${SKILL_SLOT2}`;
          sel.onchange = () => {
            if (sel.value && sel.value !== cur) applyNow({ type: 'keepLearn', id: t.id, skill: sel.value, slot: i });
          };
          pick.appendChild(sel);
        }
        card.appendChild(row);
      }
      list.appendChild(card);
      if (cls === 'mage') {
        const bl = keepCard('Bless the next night', 'for one Tide', '<p class="setting-desc">Tick <b>Auto</b> and that blessing is bought by itself each time you call a Night, while you have the Faith.</p>');
        for (const id of BLESSING_IDS) {
          const B = BLESSINGS[id];
          const row = document.createElement('div');
          row.className = 'keep-troop';
          row.innerHTML = `<span><b>${B.name}</b> (rank ${B.rank}): ${esc(B.desc)}</span>`;
          row.appendChild(keepBtn(k.blessings.includes(id) ? 'Blessed' : `${B.faith} Faith`, () => applyNow({ type: 'keepBless', id }), { primary: true, disabled: k.blessings.includes(id) || lvl < B.rank || k.faith < B.faith || on }));
          // (0.99.4) or bought by itself before every Night
          const auto = document.createElement('label');
          auto.className = 'bless-auto';
          auto.title = lvl < B.rank ? `Opens at rank ${B.rank}` : `Buy ${B.name} by itself each time you call a Night (if you have the Faith)`;
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = (k.autoBless || []).includes(id);
          cb.disabled = lvl < B.rank;
          cb.addEventListener('change', () => applyNow({ type: 'keepAutoBless', id, on: cb.checked }));
          auto.append(cb, document.createTextNode(' Auto'));
          row.appendChild(auto);
          bl.appendChild(row);
        }
        list.appendChild(bl);
      }
    }
    if (cls === 'rogue') {
      const T = KEEP.trade;
      const card = keepCard('Trade', '', `<p class="setting-desc">Faith comes in while you are away: ${KEEP.produce.base + KEEP.produce.perMarket * lvl} an hour with the Market at level ${lvl} (up to ${KEEP.produce.capHours} hours banked).</p>`);
      // (0.96) in bulk: an amount of your own, a few steps, or everything (asked first)
      const sellLots = Math.floor(k.stone / 10), buyLots = Math.floor(k.faith / T.faithPer);
      const row = (label, unit, have, lotSize, dir, rate) => {
        const r = document.createElement('div');
        r.className = 'keep-trade';
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = String(lotSize);
        inp.step = String(lotSize);
        inp.value = String(Math.min(have, lotSize * 100) || lotSize);
        inp.title = `${unit} to trade (in steps of ${lotSize})`;
        const out = document.createElement('span');
        out.className = 'setting-desc';
        const lotsOf = () => Math.max(0, Math.floor((Number(inp.value) || 0) / lotSize));
        const say = () => (out.textContent = `= ${rate(lotsOf()).toLocaleString()}`);
        inp.addEventListener('input', say);
        say();
        r.append(document.createTextNode(label), inp, out);
        r.appendChild(keepBtn('Trade', () => applyNow({ type: 'keepTrade', dir, n: lotsOf() }), { primary: true, disabled: have < lotSize }));
        for (const m of [10, 100]) if (have >= lotSize * m) r.appendChild(keepBtn(`${(lotSize * m).toLocaleString()}`, () => applyNow({ type: 'keepTrade', dir, n: m }), { quick: true }));
        const all = Math.floor(have / lotSize);
        r.appendChild(keepBtn('All', () => confirmModal({
          title: dir === 'sell' ? 'Sell all your Wishstone?' : 'Spend all your Faith on Wishstone?',
          html: `<p>${dir === 'sell' ? `Sell <b>${(all * 10).toLocaleString()} Wishstone</b> for <b>${rate(all).toLocaleString()} Faith</b>?` : `Spend <b>${(all * T.faithPer).toLocaleString()} Faith</b> for <b>${rate(all).toLocaleString()} Wishstone</b>?`}</p><p class="setting-desc">There is no undoing a trade (only trading back, at the Market's rate).</p>`,
          ok: dir === 'sell' ? 'Sell it all' : 'Spend it all',
          onOk: () => applyNow({ type: 'keepTrade', dir, n: all }),
        }), { disabled: all < 1, title: 'Everything, after you confirm' }));
        card.appendChild(r);
      };
      row('Sell Wishstone ', 'Wishstone', k.stone, 10, 'sell', (lots) => lots * T.stoneFor(lvl));
      card.insertAdjacentHTML('beforeend', `<p class="setting-desc">10 Wishstone sells for ${T.stoneFor(lvl)} Faith; ${T.faithPer} Faith buys ${T.stoneOut(lvl)} Wishstone.${sellLots || buyLots ? '' : ''}</p>`);
      row('Buy Wishstone with Faith ', 'Faith', k.faith, T.faithPer, 'buy', (lots) => lots * T.stoneOut(lvl));
      list.appendChild(card);
    }
  }

  /** A settler: who they are, how close you are, and the story Ysolde tells. */
  function renderSettler(id) {
    const S = SETTLERS[id], k = world.player.keep;
    const s = k && k.settlers[id];
    $('talk-role').textContent = `${S.role} · level ${settlerLevel(s)} of ${KEEP.settlerMax}`;
    $('talk-name').textContent = S.name;
    $('talk-keys').classList.add('hidden');
    $('talk-line').textContent = talkNote || S.greet;
    const list = $('talk-quests');
    list.innerHTML = '';
    if (!k) return;
    const mine = k.wishes.filter((w) => w.who === id);
    for (const w of mine) {
      const el = document.createElement('div');
      el.className = 'quest' + (w.done ? ' ready' : '');
      el.innerHTML = `<h4>${w.done ? 'Answered' : 'Their wish'}</h4><p>"${esc(wishText(w))}"</p><div class="goal">${esc(wishGoal(w))}</div>`;
      if (w.done) {
        // (1.9.23) the book over their head means this: hand it in to them, here (the board still takes it too)
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'primary';
        go.textContent = `Tell ${S.name} it's done`;
        go.addEventListener('click', () => {
          talkNote = '';
          applyNow({ type: 'keepAnswer', i: k.wishes.indexOf(w) });
        });
        el.appendChild(go);
      }
      list.appendChild(el);
    }
    if (id === 'ysolde' && k.told.length) {
      // the chapters heard so far, to hear again
      const el = document.createElement('div');
      el.className = 'quest';
      el.innerHTML = `<h4>The story so far<small>${k.told.length} of ${CHAPTERS.length} chapters</small></h4>`;
      for (const ch of CHAPTERS.filter((c) => k.told.includes(c.id))) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ghost';
        b.textContent = ch.name;
        b.addEventListener('click', () => showChapter(ch.id));
        el.appendChild(b);
      }
      list.appendChild(el);
    }
  }

  /** A chapter of the keep's story, read in the talk panel. */
  function showChapter(chId) {
    if (!CHAPTERS.some((c) => c.id === chId)) return;
    talkTo = 'chapter:' + chId;
    talkNote = '';
    setMode('talk');
  }
  function renderChapter(chId) {
    const ch = CHAPTERS.find((c) => c.id === chId);
    if (!ch) return;
    $('talk-keys').classList.add('hidden');
    $('talk-role').textContent = `The story, as the keep tells it · ${CHAPTERS.indexOf(ch) + 1} of ${CHAPTERS.length}`;
    $('talk-name').textContent = ch.name;
    $('talk-line').textContent = 'Old Ysolde settles by the fire. The children are already listening.';
    const list = $('talk-quests');
    list.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'quest keep-chapter';
    el.innerHTML = ch.text.map((t) => `<p>${esc(t)}</p>`).join('');
    list.appendChild(el);
  }

  function renderBounties() {
    const p = world.player;
    $('talk-role').textContent = 'Jobs for anyone handy';
    $('talk-name').textContent = 'Bounty Board';
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-keys').classList.add('hidden');
    const frags = (p.misc && p.misc.fragment) || 0;
    $('talk-line').textContent = talkNote || `Notes pinned three deep by the people of Haven. Finish one anywhere, then come back here for the reward. (You have ${frags} Immortal Fragment${frags === 1 ? '' : 's'}: ${FRAGMENTS.craft} craft an Immortal on the gear screen, from level ${FRAGMENTS.craftLevel}.)`;
    if (world.trial || !p.bounties || !p.bounties.length) {
      $('talk-line').textContent = 'The notes are all for people who live here. Come back on your own road.';
      return;
    }
    const swap = Math.round(BOUNTY.swapGold * (1 + p.level / 10));
    {
      // (1.9.48) every finished job's reward at once, and a switch to track all the jobs (in the tracker and as they move)
      const top = document.createElement('div');
      top.className = 'bounty-top';
      const ready = p.bounties.filter((b) => b && b.done).length;
      const all = document.createElement('button');
      all.type = 'button';
      all.className = ready ? 'primary' : 'ghost';
      all.disabled = !ready;
      all.textContent = ready ? `Take all ${ready} reward${ready === 1 ? '' : 's'}` : 'No rewards to take yet';
      all.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'claimAllBounties' }); });
      const tr = document.createElement('label');
      tr.className = 'bounty-track';
      tr.innerHTML = `<input type="checkbox" ${hud.isTracked('b:*') ? 'checked' : ''}/> Track every job (in the quest list, and as each one moves)`;
      tr.querySelector('input').addEventListener('change', (e) => { hud.setTrackAllBounties(e.target.checked); });
      top.append(all, tr);
      list.appendChild(top);
    }
    p.bounties.forEach((b, i) => {
      const el = document.createElement('div');
      el.className = 'quest' + (b.done ? ' ready done-bounty' : '');
      el.innerHTML = `<h4>${esc(b.text)}</h4><div class="bounty-prog">${b.done ? 'Done: take the reward' : b.need > 1 ? `${b.n} / ${b.need}` : 'Not yet'}${b.pre ? ` <span class="muted">(${b.pre} from what you had already done)</span>` : ''}</div><div class="rewards">Reward: ${rewardLine(b.reward)}</div>`;
      const row = document.createElement('div');
      row.className = 'bounty-btns';
      const btn = document.createElement('button');
      btn.type = 'button';
      if (b.done) {
        btn.className = 'primary';
        btn.textContent = 'Take the reward';
        btn.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'claimBounty', i }); });
      } else {
        btn.className = 'ghost';
        btn.textContent = `Swap for another · ${swap} gold`;
        btn.disabled = p.gold < swap;
        btn.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'swapBounty', i }); });
      }
      row.appendChild(btn);
      el.appendChild(row);
      list.appendChild(el);
    });
  }

  /** A boss's altar (0.33): press a Remnant Sigil in to call its Remnant now. */
  /** Red Scarf, Part Two (0.47): Tomas on the Greenwood road, and the choice. */
  function renderTomasHusk() {
    const npc = NPCS.tomashusk;
    $('talk-role').textContent = npc.role;
    $('talk-name').textContent = npc.name;
    $('talk-keys').classList.add('hidden');
    $('talk-line').textContent = talkNote || npc.greet;
    const list = $('talk-quests');
    list.innerHTML = '';
    const choose = (label, text, choice) => {
      const el = document.createElement('div');
      el.className = 'quest well-choice';
      el.innerHTML = `<p>${esc(text)}</p>`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = choice === 'rest' ? 'primary' : 'ghost';
      b.textContent = label;
      b.addEventListener('click', () => { setMode('play'); applyNow({ type: 'scarfChoice', choice }); });
      el.appendChild(b);
      list.appendChild(el);
    };
    choose('Untie the scarf', 'Unwind the red scarf, gently. Without it he stops, and stands, and lies down in the grass by the road as if he had only been waiting for someone to say he could. Pip will have his scarf, and will know.', 'rest');
    choose('Let him keep walking', 'Step aside. He goes on toward Haven, the way he always has, and does not get there. Pip will not know. Some day, maybe, he will get there after all.', 'walk');
    const note = document.createElement('p');
    note.className = 'setting-desc';
    note.textContent = 'You cannot take this back.';
    list.appendChild(note);
  }

  /** The palace stair (0.46): go down into an Asterfell delve, at any strength up to one past the hardest cleared (1.89). */
  function renderDelve() {
    const p = world.player;
    $('talk-role').textContent = 'Asterfell, under the palace';
    $('talk-name').textContent = 'The palace stair';
    $('talk-keys').classList.add('hidden');
    $('talk-line').textContent = talkNote || `A stair of starglass goes down under the palace, room after room, to the Throne Room. Every room must be cleared before the next one opens; something waits beside the empty throne. Each one down is harder and goes deeper; clearing one opens the next. The first clear of each gives a Remnant Sigil and an Unwishing Glass.${p.delveBest ? ` (Cleared up to tier ${TIERS[p.delveBest].numeral}.)` : ''}`;
    const list = $('talk-quests');
    list.innerHTML = '';
    const leader = !net || net.role === 'host' || !!net.server;
    for (let t = 1; t <= world.delveMax(p); t++) {
      const rooms = 3 + (t >= 3 ? 1 : 0) + (t >= 5 ? 1 : 0);
      const el = document.createElement('div');
      el.className = 'quest';
      el.innerHTML = `<h4>${tierLabel(t)} · ${TIERS[t].name}<small>${rooms} rooms</small></h4><div class="goal">${(p.delveBest || 0) >= t ? 'Cleared' : 'Not cleared yet: a Remnant Sigil and an Unwishing Glass the first time'}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary';
      btn.textContent = leader ? 'Go down' : 'The party leader leads the way';
      btn.disabled = !leader;
      btn.addEventListener('click', () => { setMode('play'); applyNow({ type: 'enterDelve', tier: t }); });
      el.appendChild(btn);
      list.appendChild(el);
    }
  }

  /**
   * (0.59) The Echo Ring's stones in Haven. On the server world: choose what you are here for and a
   * checkpoint, and wake it (a run of your own, on the server). In the browser: up to the camp.
   */
  /**
   * (1.9.35) The Nightmare Board in Haven: for each class, the most Eternity Essence one hero earned from a single
   * Nightmare boss, kept by the server world. The top three of each are its Champions, and wear the Champion's look.
   */
  let nmBoardCls = null;
  function renderNightmareBoard() {
    const p = world.player;
    $('talk-role').textContent = 'The best single fights against a Nightmare';
    $('talk-name').textContent = 'The Nightmare Board';
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-line').textContent = `Names cut into black stone, with what each one earned from a single Nightmare boss. A Nightmare boss pays Eternity Essence for every point of damage it takes, and it is sized to how hard you hit, so the only way up this board is to hit harder. The board counts ${fmtEss(BOARD_SCORE)} points for each Essence. The top ${NM_CHAMPIONS} on each class's board are its Champions: while they hold the place they wear the Champion's look, wings of white-gold light, a laurel of gold over the head and a trail of golden dust, for everyone to see.`;
    const boards = (net && net.roster && net.roster.nmTop) || null;
    const cls = nmBoardCls && CLASSES[nmBoardCls] ? nmBoardCls : world.cls in CLASSES ? world.cls : Object.keys(CLASSES)[0];
    const box = document.createElement('div');
    box.className = 'quest nm-board';
    const seg = document.createElement('div');
    seg.className = 'segmented wrap';
    for (const id of Object.keys(CLASSES)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = CLASSES[id].name;
      b.setAttribute('aria-pressed', id === cls ? 'true' : 'false');
      b.addEventListener('click', () => {
        nmBoardCls = id;
        if (net) net.boardPage = null; // (level 200) back to its top page
        renderNightmareBoard();
      });
      seg.appendChild(b);
    }
    box.appendChild(seg);
    const pg = net && net.boardPage && net.boardPage.cls === cls ? net.boardPage : null; // (level 200) a page asked for
    const rows = pg ? pg.rows : boards ? boards[cls] || [] : null;
    const myName = net && net.roster ? ((net.roster.players || []).find((pl) => pl.pid === net.pid) || {}).name : null;
    let html = '';
    if (!boards) html += `<p class="setting-desc">The board is kept on a server world: play there to be on it. Your best is still yours.</p>`;
    else if (!rows.length) html += `<p class="setting-desc">No ${esc(CLASSES[cls].name)} has fought a Nightmare boss here yet. Be the first.</p>`;
    else {
      html += '<ol class="nm-rows">' + rows.map((r, i) => {
        const place = r.place || i + 1;
        const champ = place <= NM_CHAMPIONS;
        const mine = r.me || (myName && r.name === myName && cls === world.cls);
        return `<li class="${champ ? 'champ champ' + place : ''}${mine ? ' me' : ''}"><span class="nm-place">${champ ? '♛' : place}</span><b>${esc(r.name)}</b>${rankBadge(r.best != null ? r.best : r.ess)}<em>${fmtEss(r.ess)} points</em><small>${esc(r.boss || '')}</small></li>`; // (1.21) each with their rank
      }).join('');
      html += '</ol>';
      // (level 200) pages: Ko Ko, "so players below top 10 can see who is sitting near them for them to aim to beat"
      {
        const page = pg ? pg.page : 1, pages = pg ? pg.pages : Math.max(1, Math.ceil(((net.roster.nmMine || {})[cls] || {}).of / BOARD_PAGE) || 1);
        html += `<div class="nm-pager"><button type="button" class="ghost tiny" data-bpage="${page - 1}"${page <= 1 ? ' disabled' : ''}>‹ Higher</button><button type="button" class="ghost tiny" data-bpage="0">Near me</button><span>Page ${page}${pg ? ` of ${pages}` : ''}</span><button type="button" class="ghost tiny" data-bpage="${page + 1}"${pg && page >= pages ? ' disabled' : ''}>Lower ›</button></div>`;
      }
      // (1.21.3) under the top ten, always: your own row, set apart with a border (your place on this class's board)
      const meRow = pg && pg.rows.some((r) => r.me) ? null : net && net.roster && ((net.roster.nmMine || {})[cls] || (cls === world.cls && net.roster.nmMe));
      if (meRow) html += `<ol class="nm-rows nm-mine-row"><li class="me${meRow.place <= NM_CHAMPIONS ? ' champ champ' + meRow.place : ''}"><span class="nm-place">${meRow.place}</span><b>${esc(myName || 'You')} <i>you · ${meRow.place} of ${meRow.of}</i></b>${rankBadge(meRow.best != null ? meRow.best : meRow.ess)}<em>${fmtEss(meRow.ess)} points</em><small>${esc(meRow.boss || '')}</small></li></ol>`;
    }
    // (1.21) your rank, the next one and how far; who is just above you on this board
    {
      const R = rankOf(myRank ? myRank.ess : 0);
      const pct = R.next ? Math.max(0, Math.min(100, (Math.log10(Math.max(1e-3, myRank ? myRank.ess : 0) + 1) - Math.log10(R.at + 1)) / (Math.log10(R.next.at + 1) - Math.log10(R.at + 1)) * 100)) : 100;
      const me2 = net && net.roster && net.roster.nmMe;
      html += `<div class="nm-rank"><div class="nm-rank-top">Your rank ${rankBadge(myRank ? myRank.ess : 0, myRank && myRank.ess > 0 ? myRank.cls : '')}<button type="button" class="ghost tiny" data-ranktable="1">Rank table</button></div>`
        + (R.next ? `<div class="nm-rank-bar" style="--rc:${rankCss(R.next)}"><i style="width:${pct.toFixed(1)}%"></i><span><b>${fmtEss(R.toNext)}</b> points to <b style="color:${rankCss(R.next)}">${esc(R.next.name)}</b> (a best of ${fmtEss(R.next.at)} from one boss)</span></div>` : '<p class="setting-desc">The highest rank there is.</p>')
        + (cls === world.cls && me2 && me2.above ? `<p class="nm-above">Just above you: <b>${esc(me2.above.name)}</b>, ${fmtEss(me2.above.ess)} points. You are ${me2.place} of ${me2.of}.</p>` : cls === world.cls && me2 && me2.place === 1 ? '<p class="nm-above">You are first on this board.</p>' : '')
        + (!boards ? '<p class="setting-desc">Ranks rise only on a server world (your best there counts, on any class).</p>' : '')
        + '</div>';
    }
    const mine = cls === world.cls && p.nmBest;
    html += `<p class="nm-mine">${cls === world.cls ? (mine ? `Your best as a ${esc(CLASSES[cls].name)}: <b>${fmtEss(Math.round(p.nmBest.ess * BOARD_SCORE))} points</b> (${p.nmBest.ess.toLocaleString(undefined, { maximumFractionDigits: 2 })} Essence) (${esc(p.nmBest.boss || 'a Nightmare boss')}).` : `You have not taken Essence from a Nightmare boss as a ${esc(CLASSES[cls].name)} yet.`) : ''}</p>`;
    const champHere = net && net.champs && net.champs.get(net.pid);
    if (champHere) html += `<p class="nm-champ-you">You are a Nightmare Champion: place ${champHere} of the ${esc(CLASSES[world.cls].name)}s.</p>`;
    const body = document.createElement('div');
    body.innerHTML = html;
    box.appendChild(body);
    list.appendChild(box);
    const rt = box.querySelector('[data-ranktable]');
    if (rt) rt.addEventListener('click', () => showRankTable());
    for (const b of box.querySelectorAll('[data-bpage]')) b.addEventListener('click', () => { if (net && net.room) net.room.send({ t: 'boardPage', cls, page: Number(b.dataset.bpage) }); });
  }
  /** (1.21) Every rank, what reaches it and what it brings; yours marked. */
  /**
   * (level 200) The Boss Hall (sim/bosshall.js): the daily and weekly bosses, what each pays, what is left today and
   * this week, and a way in (from a town). K, or the button in the Waygate's list.
   */
  /**
   * (2.16.0) Your records: every boss with a room of its own, your best time and grade on this hero (S for a clean
   * fight: no falls, hardly a heavy blow). Something to chase on bosses you can already beat.
   */
  function bossRecordsHtml(p) {
    const best = p.bossBest || {}, mm = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
    const types = Object.keys(BOSS_MECH);
    const sN = types.filter((t) => Object.entries(best).some(([k, v]) => k.split(':')[0] === t && v.g === 'S')).length;
    const cells = types.map((t) => {
      const mine = Object.entries(best).filter(([k]) => k.split(':')[0] === t).map(([, v]) => v);
      const top = mine.sort((a, b) => 'SABCD'.indexOf(a.g) - 'SABCD'.indexOf(b.g) || a.t - b.t)[0];
      return `<li class="${top ? 'g-' + top.g : 'none'}"><b>${top ? esc(top.g) : '·'}</b><span>${esc(ENEMIES[t] ? ENEMIES[t].name : t)}</span><em>${top ? `${mm(top.t)} · ${mine.reduce((a, v) => a + (v.n || 1), 0)}×` : 'not yet'}</em></li>`;
    }).join('');
    const day = Math.floor(Date.now() / 86400000), bt = bountyFor(day, p.level, bossLevels()), done = p.bounty && p.bounty.day === day;
    const bountyLine = bt ? `<p class="setting-desc bounty-line"><b>Today's Boss Bounty:</b> ${esc(ENEMIES[bt].name)} · beat it with grade A or better for ${BOSS_BOUNTY.shards} starglass shards and gold${done ? ' · <i>done today</i>' : ''}</p>` : '';
    return `<h4 class="rec-h">Your records <small>(${sN} of ${types.length} at grade S)</small></h4>${bountyLine}<ul class="boss-recs">${cells}</ul>`;
  }
  function showBossHall() {
    let box = $('boss-hall');
    if (!box) {
      box = document.createElement('div');
      box.id = 'boss-hall';
      box.className = 'rank-table-like';
      box.dataset.esc = '1';
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        if (e.target === box || e.target.closest('[data-act="close"]')) { box.classList.add('hidden'); return; }
        const go = e.target.closest('[data-hall]');
        if (go && !go.disabled) { applyNow({ type: 'bossHall', id: go.dataset.hall, diff: go.dataset.diff }); box.classList.add('hidden'); }
      });
    }
    const p = world.player;
    const now = Date.now();
    const rec = hallNow(JSON.parse(JSON.stringify(p.hall || { daily: {}, weekly: {}, beaten: {} })), dayOf(now), hallWeek(now));
    const inTown = !!(world.map && (world.map.safe || world.inTown()));
    const untilDay = Math.max(0, (dayOf(now) + 1) * 86400000 - now), untilWeek = Math.max(0, hallWeekEnds(now) - now);
    const hm = (ms) => `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
    const why = { level: 'Too low a level', normalFirst: 'Beat Normal first', cleared: 'Cleared', town: 'From a town', prequest: 'Walk its road first (see below its name)' };
    const row = (id) => {
      const B = BOSS_HALL[id], P = PAY[B.kind];
      const done = (B.kind === 'daily' ? rec.daily : rec.weekly)[id];
      const btns = DIFF_IDS.map((d) => {
        const w = hallWhy(rec, id, d, p.level, world.hallPreOpen(id)) || (inTown ? null : 'town');
        return `<button type="button" class="${w ? 'ghost' : 'primary'} tiny" data-hall="${id}" data-diff="${d}"${w ? ` disabled title="${esc(why[w] || '')}"` : ''}>${DIFFS[d].name}</button>`;
      }).join(' ');
      const pays = B.kind === 'daily'
        ? `${Math.round(P.exp * 100)}% of a level's EXP, ${P.fragments} Immortal Fragments, ${Math.round(P.immortal.normal * 100)}% an Immortal (Hard: ${DIFFS.hard.pay}x, ${Math.round(P.immortal.hard * 100)}%)`
        : `${P.eternal.normal} Eternal Fragments (Hard ${P.eternal.hard}), ${P.fragments} Immortal Fragments, ${Math.round(P.exp * 100)}% of a level's EXP${P.immortal.hard ? `, Hard ${Math.round(P.immortal.hard * 100)}% an Immortal` : ''}`;
      // (2.14.0) its road (hallquests.js): who to see, and how far along
      const C = HALL_PRE[id], road = C && !world.hallPreOpen(id) ? (() => {
        const n = C.quests.filter((q) => world.questState(q.id) === 'done').length, next = C.quests[n];
        const who = NPCS[C.giver] ? NPCS[C.giver].name : 'someone';
        return `<br><small class="hall-road">First, its road (${n} of ${C.quests.length}): <b>${esc(next.name)}</b>, from ${esc(who)} in ${esc(C.town)}${p.level < next.level - 1 ? ` (level ${next.level - 1} and up)` : ''}</small>`;
      })() : '';
      return `<tr class="${done ? 'past' : ''}"><td><b>${esc(B.name)}</b><br><small>Level ${B.level} · ${esc(B.blurb)}</small>${road}</td><td><small>${pays}</small></td><td>${done ? `<i>Cleared on ${DIFFS[done].name}</i>` : btns}</td></tr>`;
    };
    box.innerHTML = `<div class="rt-card"><h3>The Boss Hall</h3><p class="setting-desc">Daily bosses can be cleared once a day (resets in ${hm(untilDay)}), weekly ones once a week (resets in ${hm(untilWeek)}), on Normal or Hard. Hard opens once you have beaten Normal. Only daily bosses give Immortals and Immortal Fragments; only weekly ones give Eternal Fragments.${inTown ? '' : ' <b>Go in from a town.</b>'}</p>
      <table><thead><tr><th>Daily</th><th>Pays</th><th></th></tr></thead><tbody>${BOSS_HALL_IDS.filter((id) => BOSS_HALL[id].kind === 'daily').map(row).join('')}</tbody>
      <thead><tr><th>Weekly</th><th>Pays</th><th></th></tr></thead><tbody>${BOSS_HALL_IDS.filter((id) => BOSS_HALL[id].kind === 'weekly').map(row).join('')}</tbody></table>
      ${bossRecordsHtml(p)}
      <button type="button" class="ghost" data-act="close">Close</button></div>`;
    box.classList.remove('hidden');
  }
  function showRankTable() {
    let box = $('rank-table');
    if (!box) {
      box = document.createElement('div');
      box.id = 'rank-table';
      box.dataset.esc = '1'; // (1.21.2) Esc closes it
      document.body.appendChild(box);
      box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-act="close"]')) box.classList.add('hidden'); });
    }
    const mineI = rankIndex(myRank ? myRank.ess : 0);
    const bring = (R) => [R.glow ? 'a glow behind your name' : '', R.trail === 'peak' ? 'the Peak trail' : R.trail === 'supreme' ? 'the Supreme trail' : R.trail === 'unrivaled' ? 'the Unrivaled trail, a prism' : ''].filter(Boolean).join(', ') || 'its colour on your name';
    let group = '';
    const rows = RANKS.map((R, i) => {
      const head = R.group !== group ? `<tr class="rt-group"><th colspan="3">${esc(R.group)}</th></tr>` : '';
      group = R.group;
      return `${head}<tr class="${i === mineI ? 'me' : i < mineI ? 'past' : ''}"><td><span class="rank-badge" style="--rc:${rankCss(R)}">${esc(R.name)}</span>${i === mineI ? ' <i>you</i>' : ''}</td><td class="rt-at">${i ? `${fmtEss(R.at)}` : 'to start'}</td><td>${esc(bring(R))}</td></tr>`;
    }).join('');
    box.innerHTML = `<div class="rt-card"><h3>Ranks</h3><p class="setting-desc">Your rank is your account's best on the Nightmare Board: the best score any of your heroes has made against one Nightmare boss (${fmtEss(BOARD_SCORE)} points for each Eternity Essence it paid), on a server world. It only rises. Your rank on the class you play is shown beside it when it is lower.</p><table><thead><tr><th>Rank</th><th>Points from one boss</th><th>Brings</th></tr></thead><tbody>${rows}</tbody></table><button type="button" class="ghost" data-act="close">Close</button></div>`;
    box.classList.remove('hidden');
  }
  /**
   * (2.16.0) The Echo Ring's stones now call up the Echo Gauntlet (sim/gauntlet.js): this week's six bosses and two
   * modifiers, your best, the server's board for the week by subclass, and the way in.
   */
  let gDepthPick = 0; // (Echo Depth) the depth chosen in the window
  function renderGauntlet() {
    const p = world.player;
    $('talk-role').textContent = 'On the west side of Haven';
    $('talk-name').textContent = 'The Echo Gauntlet';
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-line').textContent = talkNote || 'The stones remember every boss that ever fell on this mountain. Each week they choose six, and anyone who presses a hand to the glass meets the same six, one after another.';
    const wk = hallWeek(Date.now()), plan = weekPlan(wk);
    const ends = Math.max(0, hallWeekEnds(Date.now()) - Date.now());
    const kind = { ward: 'wards', haven: 'light', channel: 'channel' };
    const g = cleanGauntlet(p.gauntlet), open = g.open; // (Echo Depth)
    if (!(gDepthPick >= 1 && gDepthPick <= open)) gDepthPick = open;
    const mine = g.week === wk && g.floors ? `${g.depth > 1 ? `depth ${g.depth}, ` : ''}${g.floors} of ${GAUNTLET.floors} floors in ${Math.floor(g.secs / 60)}:${String(g.secs % 60).padStart(2, '0')}` : 'no run yet';
    const mods = depthMods(plan, gDepthPick);
    { // (2.20.0) the World Boss: one boss a week, everyone's points in one pool (sim/worldboss.js)
      const rec = wbNow(p.worldBoss, dayOf(Date.now()), wk), shared = (net && net.roster && net.roster.wb) || null, pool = worldPool(shared, rec);
      const tier = worldTier(rec.pts), left = Math.max(0, WORLD.strikes - rec.used), lowW = p.level < WORLD.minLevel;
      const pct = Math.min(100, Math.round((pool.total / pool.goal) * 100)), felled = pool.total >= pool.goal;
      const kindW = { ward: 'It raises wards: break them first.', haven: 'It marks one safe circle: stand in it.', channel: 'It channels a great blow: hit it hard to break the cast.' }[worldBossKind(wk)] || '';
      const n = (v) => v.toLocaleString('en-US');
      const wb = document.createElement('div');
      wb.className = 'quest wb-panel';
      wb.id = 'wb-panel';
      wb.innerHTML = `<div class="wb-head"><b>World Boss</b><span>this week</span></div>
        <div class="wb-name">${esc(worldBossName(wk))}</div>
        <div class="wb-bar${felled ? ' done' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="The server's pool"><i style="width:${pct}%"></i><span>${felled ? 'Felled this week' : `${n(pool.total)} of ${n(pool.goal)} points`}</span></div>
        <p class="setting-desc">${shared ? `Everyone on the server world wears it down together: ${pool.heroes} player${pool.heroes === 1 ? ' has' : 's have'} struck this week.` : 'On the server world everyone wears it down together. Here, the pool is your own.'} ${esc(kindW)}</p>
        <div class="wb-mine"><div><b>${n(rec.pts)}</b><small>your points this week</small></div><div><b>${left} of ${WORLD.strikes}</b><small>strikes left today</small></div><div><b>${rec.best ? n(rec.best) : '–'}</b><small>your best strike</small></div></div>
        <ol class="wb-tiers">${WORLD.tiers.map((t, i) => `<li class="${rec.pts >= t ? (rec.claimed > i ? 'taken' : 'open') : ''}"><b>${n(t)}</b><span>${WORLD.pay[i].shards} shards${WORLD.pay[i].prism ? ', a Dull Prism' : ''}${WORLD.pay[i].glass ? `, a ${p.level >= 100 ? 'Wishglass' : 'second Dull Prism'}` : ''}</span><em>${rec.claimed > i ? 'taken' : rec.pts >= t ? 'open' : ''}</em></li>`).join('')}
          <li class="${felled && rec.pts >= WORLD.minShare ? (rec.felled ? 'taken' : 'open') : ''}"><b>Felled</b><span>${WORLD.felled.shards} shards, ${WORLD.felled.prism} Dull Prisms, for everyone who gave ${WORLD.minShare} points</span><em>${rec.felled ? 'taken' : felled && rec.pts >= WORLD.minShare ? 'open' : ''}</em></li></ol>
        <p class="setting-desc">A strike is ${Math.floor(WORLD.secs / 60)}:${String(WORLD.secs % 60).padStart(2, '0')} at your own level, with five lives. Every bar you break is 100 points, whatever your level.</p>
        <div class="wb-acts"></div>`;
      list.appendChild(wb);
      const acts = wb.querySelector('.wb-acts');
      const strike = document.createElement('button');
      strike.type = 'button'; strike.className = 'primary'; strike.id = 'wb-strike';
      strike.textContent = lowW ? `From level ${WORLD.minLevel}` : left ? `Strike the World Boss (${left} left today)` : 'No strikes left today';
      strike.disabled = lowW || !left;
      strike.addEventListener('click', () => { applyNow({ type: 'worldBoss', do: 'enter' }); if (mode === 'talk') setMode('play'); });
      acts.appendChild(strike);
      if (tier > rec.claimed) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost'; b.textContent = tier - rec.claimed > 1 ? `Open ${tier - rec.claimed} chests` : 'Open your chest'; b.addEventListener('click', () => applyNow({ type: 'worldBoss', do: 'claim', what: 'tier' })); acts.appendChild(b); }
      if (felled && !rec.felled && rec.pts >= WORLD.minShare) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost'; b.textContent = 'Take the felled chest'; b.addEventListener('click', () => applyNow({ type: 'worldBoss', do: 'claim', what: 'felled' })); acts.appendChild(b); }
      if (shared && shared.top && shared.top.length) wb.insertAdjacentHTML('beforeend', `<h4 class="breach-board-h">Most given this week</h4><ol class="breach-board">${shared.top.map((r) => `<li><b>${esc(r.name)}</b> <em>${n(r.pts)} points</em></li>`).join('')}</ol>`);
      if (CONFIG.SYSTEM_TUTORIALS && tutSeenSet().has('gauntlet') && !tutSeenSet().has('worldboss')) later(300, () => teach('worldboss'));
    }
    const box = document.createElement('div');
    box.className = 'quest g-panel';
    const board = (net && net.roster && net.roster.gauntlet) || null;
    const rowOf = (r) => `<li><b>${esc(r.name)}</b> <span>${esc(SPECS[r.spec] ? SPECS[r.spec].name : r.spec)}</span> <em>${(r.depth || 1) > 1 ? `depth ${r.depth} · ` : ''}${r.floors}/${GAUNTLET.floors} · ${Math.floor(r.secs / 60)}:${String(r.secs % 60).padStart(2, '0')}</em></li>`;
    box.innerHTML = `<div class="g-week"><b>Week ${wk}</b> · changes in ${Math.floor(ends / 86400000)}d ${Math.floor((ends % 86400000) / 3600000)}h</div>
      <ol class="g-floors">${plan.floors.map((t, i) => `<li><span class="g-n">${i + 1}</span> ${esc(ENEMIES[t].name)} <small>(${kind[BOSS_MECH[t].kind]})</small></li>`).join('')}</ol>
      ${open > 1 ? `<div class="g-depths" role="group" aria-label="Echo Depth">${Array.from({ length: open }, (_, i) => i + 1).map((d) => `<button type="button" class="g-depth${d === gDepthPick ? ' on' : ''}" data-depth="${d}" aria-pressed="${d === gDepthPick}">Depth ${d}</button>`).join('')}</div>
      <p class="setting-desc">Depth ${gDepthPick}: bosses ${Math.round(100 * DEPTH.hp * (gDepthPick - 1))}% tougher and ${Math.round(100 * DEPTH.dmg * (gDepthPick - 1))}% fiercer, shards ${Math.round(100 * DEPTH.shards * (gDepthPick - 1))}% more${gDepthPick >= DEPTH.modsAt[0] ? `, ${mods.length} modifiers` : ''}. Clear all six to open the next.</p>` : ''}
      <div class="g-mods">${mods.map((m) => `<div><b>${esc(G_MODS[m].name)}</b> ${esc(G_MODS[m].desc)}</div>`).join('')}</div>
      <p class="setting-desc">At your own level, each a little tougher than the last. Five lives for the run, thirty minutes. After each floor, take one of three boons (this run only). Pays starglass shards by the floor; your best this week goes on the board, by subclass.</p>
      <p class="setting-desc"><b>Your best this week:</b> ${esc(mine)}${g.best && g.best.floors ? ` · best ever ${g.best.depth > 1 ? `depth ${g.best.depth}, ` : ''}${g.best.floors}/${GAUNTLET.floors}` : ''}${open < DEPTH.max ? ` · clear all six at depth ${open} to open depth ${open + 1}` : ''}</p>
      ${board && board.top && board.top.length ? `<h4 class="breach-board-h">This week's board</h4><ol class="breach-board">${board.top.map(rowOf).join('')}</ol>` : '<p class="setting-desc">The board for this week is empty so far.</p>'}`;
    list.appendChild(box);
    for (const b of box.querySelectorAll('.g-depth')) b.addEventListener('click', () => { gDepthPick = Number(b.dataset.depth) || 1; renderGauntlet(); });
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'primary';
    const low = p.level < GAUNTLET.minLevel;
    go.textContent = low ? `From level ${GAUNTLET.minLevel}` : open > 1 ? `Enter at depth ${gDepthPick}` : 'Enter the Gauntlet';
    go.disabled = low;
    if (low) go.title = `The Gauntlet opens at level ${GAUNTLET.minLevel}`;
    go.addEventListener('click', () => { applyNow({ type: 'gauntlet', do: 'enter', depth: gDepthPick }); if (mode === 'talk') setMode('play'); });
    list.appendChild(go);
    if (CONFIG.SYSTEM_TUTORIALS && !tutSeenSet().has('gauntlet')) later(300, () => teach('gauntlet'));
  }
  /** (2.16.0) The Gauntlet's boons after a floor: three cards (click, or 1 2 3). */
  function showBoons(ev) {
    const box = $('g-boons');
    $('gb-head').textContent = `Floor ${ev.floor} of ${ev.of} cleared: choose a boon`;
    $('gb-cards').innerHTML = ev.choices.map((id, i) => `<button type="button" class="gb-card" data-boon="${id}"><kbd>${i + 1}</kbd><b>${esc(BOONS[id].name)}</b><span>${esc(BOONS[id].desc)}</span></button>`).join('');
    $('gb-foot').textContent = ev.next ? `Next: ${ev.next}. For this run only.` : 'For this run only.';
    box.classList.remove('hidden');
    boonChoices = ev.choices.slice();
  }
  let boonChoices = null;
  $('g-boons').addEventListener('click', (e) => { const b = e.target.closest('[data-boon]'); if (b) { applyNow({ type: 'gauntlet', do: 'boon', id: b.dataset.boon }); boonChoices = null; } });
  window.addEventListener('keydown', (e) => {
    if ($('g-boons').classList.contains('hidden') || !boonChoices) return;
    const n = Number(e.key);
    if (n >= 1 && n <= boonChoices.length) { e.preventDefault(); e.stopPropagation(); applyNow({ type: 'gauntlet', do: 'boon', id: boonChoices[n - 1] }); boonChoices = null; }
  }, true);
  function renderRingStones() {
    const p = world.player;
    $('talk-role').textContent = 'On the west side of Haven';
    $('talk-name').textContent = 'The Echo Ring';
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-line').textContent = talkNote || 'Seven stones set with star-glass. Press a shard into them and they call up what the mountain remembers, wave after wave. Every wave pays out in what you came for the moment it falls, more the deeper you go, and from wave 20 the echoes come faster. Start further in and you are offered the augments the waves before would have given. After every boss, go home or push on.';
    if (net && !net.server) {
      const el = document.createElement('p');
      el.className = 'setting-desc';
      el.textContent = 'The Ring is woken alone, or on the server world. Leave the room to go up.';
      list.appendChild(el);
      return;
    }
    const f = ringFocus();
    const box = document.createElement('div');
    box.className = 'quest ring-pick';
    const row = (label, items, on, wrap = false) => {
      const h = document.createElement('div');
      h.className = 'gate-focus-h';
      h.textContent = label;
      const seg = document.createElement('div');
      seg.className = wrap ? 'segmented wrap' : 'segmented'; // (0.81.7) many checkpoints: rows of them, all in reach
      for (const [id, text, pressed] of items) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        b.addEventListener('click', () => on(id));
        seg.appendChild(b);
      }
      box.append(h, seg);
    };
    row('What you are here for', Object.keys(RING_FOCUS).map((id) => [id, RING_FOCUS[id].name, f.kind === id]), (id) => {
      settings.ringFocus = { kind: id, slot: f.slot || 'weapon' };
      storeSettings(settings);
      renderTalk();
    });
    if (f.kind === 'gear') row('Which slot', SLOTS.map((sl) => [sl, SLOT_NAMES[sl], (f.slot || 'weapon') === sl]), (sl) => {
      settings.ringFocus = { kind: 'gear', slot: sl };
      storeSettings(settings);
      renderTalk();
    });
    const max = Math.max(1, world.maxCheckpoint || 1); // (0.61.1) from the server's snapshots (a save could be another class's, or stale)
    if (!ringStart || ringStart > max) ringStart = max;
    const waves = [];
    for (let wv = 1; wv <= max; wv += CONFIG.BOSS_EVERY) waves.push([wv, `Wave ${wv}`, wv === ringStart]);
    row('Start from', waves, (wv) => {
      ringStart = wv;
      renderTalk();
    }, waves.length > 6);
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'primary';
    const cost = ringCost(ringStart); // (0.61.1)
    go.textContent = p.tickets >= cost ? `Wake it at wave ${ringStart} · ${cost} shards (you have ${p.tickets})` : `Not enough starglass shards (${cost} needed, you have ${p.tickets})`;
    go.disabled = p.tickets < cost;
    go.addEventListener('click', () => {
      if (!net) {
        // (1.9.23) playing in the browser: straight in from the stones, as on the server (no camp page between)
        persist();
        return startRun(save, ringStart);
      }
      setMode('play');
      applyNow({ type: 'enterRing', startWave: ringStart, focus: ringFocus() });
    });
    box.appendChild(go);
    const info = document.createElement('details'); // (0.61.1) what the Ring pays
    info.className = 'ring-info';
    info.open = !!ringInfoOpen;
    info.addEventListener('toggle', () => (ringInfoOpen = info.open));
    info.innerHTML = `<summary>What the Stones Remember</summary>${ringInfoHtml(p.level, ringStart, f)}`;
    box.appendChild(info);
    list.appendChild(box);
  }
  let ringStart = 0;
  let keepNight = 0; // (0.82) the Night level picked at the Hearth (0.99.4: kept in the keep, k.night, so holding N calls the same)
  /**
   * (0.85) Over the shoulder while you are incarnate in your own keep's night: the view, the crosshair, the
   * keys, and the channel's bar before it. The mouse is let go when it ends.
   */
  let shoulderUi = null;
  let shoulderTipT = 0;
  let rankSfxAt = 0; // (0.91.1)
  let shoulderPos = false; // (0.92)
  let shoulderWas = false; // (0.94)
  let shoulderSince = 0, helpHeld = false, helpPos = false; // (0.99) hold H for the controls, over the shoulder
  addEventListener('keydown', (e) => { if ((e.key === 'h' || e.key === 'H') && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) helpHeld = true; });
  addEventListener('keyup', (e) => { if (e.key === 'h' || e.key === 'H') helpHeld = false; });
  addEventListener('blur', () => (helpHeld = false));
  const DIR_SVG = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/><path d="M10 3.2l4.6 7.2h-3v6.2h-3.2v-6.2h-3z"/></svg>';
  // ---------------------------------------------------------------------------------------------------------
  // (0.99) Voices: the people of Haven and the keep greet you, chat as you pass, and call out in the night.
  // ---------------------------------------------------------------------------------------------------------
  const npcSpot = (id) => {
    const ob = world && world.map && world.map.obstacles && world.map.obstacles.find((o) => o.kind === 'npc' && o.id === id);
    if (!ob) return null;
    const look = (NPCS[id] && NPCS[id].look) || {};
    return { x: ob.x, y: 2.45 * (look.scale || 1) + 0.2, z: ob.z };
  };
  const speakerName = (who) => (NPCS[who] && NPCS[who].name) || who;
  /** Someone says a line of theirs: out loud, with a bubble over them (or, out of sight, in the feed). */
  function speak(who, moment, pri = 0, at = null, name = null) {
    if (!voice.has(who, moment)) return null;
    if (opening.active && !who.startsWith('hero_')) return null; // (1.73) in the opening only its own lines are said (Bram and Wren speak there)
    if (!who.startsWith('hero_') && world && world.tide && world.tide.state === 'on' && world.map && world.map.id === 'wishkeep') return null; // (0.99.4) the keep's people are indoors in the night
    const line = voice.say(who, moment, pri);
    if (!line) return null;
    const spot = at || npcSpot(who);
    if (spot) hud.say(renderer, spot, name || speakerName(who), line.t, line.d);
    else hud.feedText(`${name || speakerName(who)}: "${line.t}"`);
    return line;
  }
  /** One of the keep's own (a settler living there), at random. */
  const settlerHere = () => {
    const ids = ((world.map && world.map.obstacles) || []).filter((o) => o.kind === 'npc' && SETTLERS[o.id]).map((o) => o.id);
    return ids.length ? ids[Math.floor(Math.random() * ids.length)] : null;
  };
  /** One of the keep's heroes standing in the night, and their voice. */
  const heroHere = () => {
    const live = (world.troops || []).filter((t) => !t.dead);
    if (!live.length) return null;
    const t = live[Math.floor(Math.random() * live.length)];
    return { t, who: troopGender(t) === 'f' ? 'hero_f' : 'hero_m' };
  };
  function heroSays(moment, pri = 1, pick = null) {
    const h = pick || heroHere();
    if (!h) return null;
    const id = h.t.id;
    return speak(h.who, moment, pri, () => { const tr = (world.troops || []).find((o) => o.id === id); return tr && !tr.dead ? { x: tr.x, y: 2.7, z: tr.z } : null; }, h.t.name);
  }
  const later = (ms, fn) => setTimeout(fn, ms);
  const perilTold = new Set(); // (1.89) places whose Peril has been said this visit
  let hearthSaidAt = 0, fellSaidAt = 0;
  const hurtSaid = new Set();
  function voiceEvent(ev) {
    if (ev.ally || !world) return;
    const inKeep = world.map && world.map.id === KEEP.map;
    switch (ev.type) {
      case 'quest':
        if (ev.what === 'claimed' && talkTo && voice.has(talkTo, 'questDone')) { const who = talkTo; later(500, () => speak(who, 'questDone', 2)); }
        break;
      case 'tideStart':
        hurtSaid.clear();
        hud.clearBubbles(); // (0.99.4) the keep's people go indoors, and what they were saying with them
        break;
      case 'tideWave': {
        const s = settlerHere();
        if (s) speak(s, 'night', 1);
        later(2600, () => heroSays('wave'));
        break;
      }
      case 'tideBoss':
        later(1200, () => heroSays('boss', 2));
        break;
      case 'troopFall':
        if (performance.now() - fellSaidAt > 8000) {
          fellSaidAt = performance.now();
          const s = settlerHere();
          if (s) speak(s, 'heroDown', 1);
        }
        break;
      case 'buildHit':
        if (ev.id === 'hearth' && performance.now() - hearthSaidAt > 25000) {
          hearthSaidAt = performance.now();
          const s = settlerHere();
          if (s) speak(s, 'hearthHit', 1);
        }
        break;
      case 'tideBossDown': {
        const s = settlerHere();
        if (s) speak(s, 'bossDown', 2);
        break;
      }
      case 'tideEnd': {
        const s = settlerHere();
        const l = s ? speak(s, ev.won ? 'nightHeld' : 'nightLost', 2) : null;
        if (ev.won) later(((l ? l.d : 0) + 0.6) * 1000, () => heroSays('cheer', 2));
        break;
      }
      case 'statueRaised':
      case 'statueTier':
      case 'trialEnd':
        if (inKeep && (ev.type !== 'trialEnd' || ev.won)) later(1800, () => { const s = settlerHere(); if (s) speak(s, 'seraph', 2); });
        break;
    }
  }
  let voiceCheckAt = 0;
  function voiceFrame(now) {
    if (now < voiceCheckAt || !world || world.mode !== 'explore' || mode !== 'play') return;
    voiceCheckAt = now + 500;
    const p = world.player, t = world.tide;
    if (t && t.state === 'on') {
      // a hero badly hurt calls for help, once a night each
      for (const tr of world.troops || []) {
        if (tr.dead || hurtSaid.has(tr.id) || tr.hp > tr.maxHp * 0.3) continue;
        hurtSaid.add(tr.id);
        heroSays('hurt', 1, { t: tr, who: troopGender(tr) === 'f' ? 'hero_f' : 'hero_m' });
        break;
      }
      return;
    }
    // walking past someone: now and then they say something
    let best = null, bd = 3.8;
    for (const o of (world.map && world.map.obstacles) || []) {
      if (o.kind !== 'npc' || !voice.has(o.id, 'near')) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < bd) [best, bd] = [o, d];
    }
    if (best && voice.mayChat(best.id, 45000)) speak(best.id, 'near', 0);
  }

  /**
   * (0.98) Over the shoulder: a compass along the top (north is up on the map) with your heroes, the night's
   * king and the Hearth on it, and a list of your heroes down the side: their health, how far, and which way.
   */
  const COMPASS_SPAN = Math.PI * 0.62; // half the strip, either side of straight ahead
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let compassBuilt = false;
  function compassFrame() {
    const strip = shoulderUi.querySelector('.sh-cstrip'), marks = shoulderUi.querySelector('.sh-cmark'), list = shoulderUi.querySelector('.sh-heroes');
    const W = 560, yaw = renderer.shoulder.yaw || 0;
    const xOf = (bearing) => { const rel = wrapA(bearing - yaw); return Math.abs(rel) > COMPASS_SPAN ? null : W / 2 + (rel / COMPASS_SPAN) * (W / 2); };
    if (!compassBuilt) {
      compassBuilt = true;
      let h = '';
      for (let d = 0; d < 360; d += 15) {
        const name = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[d];
        h += `<i data-d="${d}" class="${name ? (name.length === 1 ? 'card' : 'mid') : 'tick'}">${name || ''}</i>`;
      }
      strip.innerHTML = h;
    }
    // north is -z (up on the map), east +x: a heading d degrees clockwise from north is the world angle d - 90
    for (const el of strip.children) {
      const x = xOf(((+el.dataset.d - 90) * Math.PI) / 180);
      el.style.display = x == null ? 'none' : '';
      if (x != null) el.style.transform = `translateX(${Math.round(x)}px)`;
    }
    const p0 = world.player, hg = renderer.hero && renderer.hero.group, p = hg ? { x: hg.position.x, z: hg.position.z } : p0; // (0.99.1) from you as drawn
    const heroes = [];
    const drawn = (pid, o) => { const v = renderer.allyViews && renderer.allyViews.get(pid), g = v && v.model && v.model.group; return g ? { x: g.position.x, z: g.position.z } : o; }; // (0.99.1) where they are seen, as their name plates are
    for (const tr of world.troops || []) heroes.push({ id: 'troop:' + tr.id, name: tr.name, ...drawn('troop:' + tr.id, { x: tr.x, z: tr.z }), hp: tr.hp, max: tr.maxHp, dead: !!tr.dead, color: tr.rar ? RARITIES[tr.rar].color : '#e8f4ff' });
    if (world.allies) for (const a of world.allies()) heroes.push({ id: 'ally:' + a.pid, name: a.name, ...drawn(a.pid, { x: a.x, z: a.z }), hp: a.hp, max: a.maxHp, dead: a.dead, color: '#7fd0ff' });
    const pins = [];
    for (const h of heroes) {
      const f = Math.max(0, Math.min(1, h.hp / Math.max(1, h.max)));
      pins.push({ x: xOf(Math.atan2(h.z - p.z, h.x - p.x)), cls: `hero${h.dead ? ' down' : f < 0.35 ? ' low' : ''}`, tip: h.name, edge: true, bearing: Math.atan2(h.z - p.z, h.x - p.x) });
    }
    const boss = world.enemies.find((e) => !e.dead && ((e.def && e.def.boss) || e.type === 'tidecaller'));
    if (boss) pins.push({ x: xOf(Math.atan2(boss.z - p.z, boss.x - p.x)), cls: 'boss', tip: boss.def.name, edge: true, bearing: Math.atan2(boss.z - p.z, boss.x - p.x) });
    const hearth = (world.keepBuilds || []).find((b) => b.id === 'hearth');
    if (hearth) pins.push({ x: xOf(Math.atan2(hearth.z - p.z, hearth.x - p.x)), cls: 'hearth', tip: 'The Hearth' });
    let mh = '';
    for (const pin of pins) {
      let x = pin.x, edge = '';
      if (x == null) {
        if (!pin.edge) continue;
        const rel = wrapA(pin.bearing - yaw);
        x = rel > 0 ? W - 6 : 6; // off the strip: at its edge, pointing the way
        edge = rel > 0 ? ' right' : ' left';
      }
      mh += `<b class="${pin.cls}${edge}" style="transform:translateX(${Math.round(x)}px)"></b>`;
    }
    marks.innerHTML = mh;
    // the heroes, down the side
    list.classList.toggle('hidden', !heroes.length);
    if (heroes.length) {
      let lh = '<h5>Your heroes</h5>';
      for (const h of heroes) {
        const f = Math.max(0, Math.min(1, h.hp / Math.max(1, h.max)));
        const d = Math.hypot(h.x - p.x, h.z - p.z);
        const rel = wrapA(Math.atan2(h.z - p.z, h.x - p.x) - yaw); // 0: ahead, +: to the right
        lh += `<div class="shh${h.dead ? ' down' : f < 0.35 ? ' low' : ''}"><span class="shh-dir" title="${rel > 2.4 || rel < -2.4 ? 'behind you' : Math.abs(rel) < 0.7 ? 'ahead' : rel > 0 ? 'to your right' : 'to your left'}" style="transform:rotate(${Math.round((rel * 180) / Math.PI)}deg)">${DIR_SVG}</span><span class="shh-name" style="color:${h.color}">${esc(h.name)}</span><span class="shh-d">${h.dead ? 'down' : `${Math.round(d)} m`}</span><i><u style="width:${Math.round(f * 100)}%"></u></i></div>`;
      }
      list.innerHTML = lh;
    }
  }
  /**
   * (1.37) The guide's switch, on the screen while you play (Ko Ko: "unless they disable the guiding lines through an
   * option (ensure there is a easy way for players to toggle off)"): it says where the line leads, and a click turns
   * the lines off or on. The same setting as Options > Quest trail; it is the browser's, so a rebirth does not touch it.
   */
  function guideSwitch(off, id, t, fb) {
    const el = $('guide-switch');
    if (!el) return;
    const playing = !!world && world.mode === 'explore' && !world.trial && mode === 'play';
    el.classList.toggle('hidden', !playing);
    if (!playing) return;
    const on = settings.questTrail !== false;
    let what = '';
    if (on && id) {
      const q = QUESTS[String(id).replace('+', '')];
      if (id === 'fight') what = 'Fight what is near';
      else if (id === 'event') what = world.happening ? ({ breach: 'Event: an Unbound Breach', meteor: 'Event: a fallen meteor', shrine: 'Event: a woken shrine', rune: 'Event: a rune', hunt: 'Event: a Bounty Hunt portal' }[world.happening.kind] || 'Event here') : 'Event here'; // (1.102)
      else if (id === 'onward') what = fb && fb.onward ? `On to ${fb.onward}` : 'The way on';
      else if (id === 'jobadv') what = 'Job advancement: your instructor'; // (2.6.3)
      else if (id === 'train') what = `Grow stronger: ${MAPS[hud.trailTrain] ? MAPS[hud.trailTrain].name : 'the road'}`;
      else if (id === 'collect' || id === 'wyrm') { const B = troveButton(world), H = world.player.spec === 'sharpshooter' ? (world.wyrmHunt && world.wyrmHunt(world.player)) : (world.troveHunt && world.troveHunt(world.player)); what = world.troveOn && world.troveOn.spec === world.player.spec ? 'Rare spawn here' : id === 'wyrm' && world.enemies.some((e) => !e.dead && e.wyrmId) ? 'Wild wyrm here' : B ? `${B.name}: ${H ? (H.W || H.I).name : ''}` : 'Your collection'; } // (1.102) a live one says so first (the name ran off the switch) // (1.74) what the line brings you to
      else if (q) what = (id[0] === '+' ? 'New quest: ' : '') + q.name;
    } else if (on) what = world.player && world.player.dead ? '' : 'You are there';
    const html = `<span>${on ? 'Guide' : 'Guide line off'}</span>${what ? `<b>${esc(what)}</b>` : ''}<i aria-hidden="true"></i>`;
    if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; el.setAttribute('aria-pressed', on ? 'true' : 'false'); el.title = on ? 'The guiding line shows what you can do next. Click to turn it off.' : 'Click to show a guiding line to what you can do next.'; }
    if (!el.dataset.wired) {
      el.dataset.wired = '1';
      el.addEventListener('click', () => {
        settings.questTrail = settings.questTrail === false;
        storeSettings(settings);
        const box = $('quest-trail'); if (box) box.checked = settings.questTrail !== false;
        el.blur();
        trailFrame(performance.now(), true);
      });
    }
  }
  /**
   * (1.26) The quest trail: a few times a second, the way to where the followed quest wants you (the one you
   * clicked in the tracker, else the first in Focus that has somewhere to go, else the main story's; with no main
   * quest open, whoever offers the next one). The renderer draws it, softly, and keeps it flowing.
   */
  let trailAt = 0, trailMap = null;
  let trailArrive = null; // (2.6.6) where the trail last arrived: it stays arrived until you walk well clear (no flicker)
  const GUIDE_COL = 0xffd88a; // (2.6.6) one trail, one colour
  /**
   * (1.65) The wyrm hunt's own way, when a Sharpshooter has nothing more pressing: to the wild wyrm (or where it will
   * land); else, away from the tracked wyrm's own maps, toward the nearest of them; else to the nearest sign-bearer.
   * Ko Ko: "guide will bring to dragon highest spawn map, mark enemies to kill".
   */
  let wyrmDue = null;
  function wyrmWay() {
    const p = world.player;
    if (!p || p.spec !== 'sharpshooter' || settings.wyrmTrail === false) return null;
    const wild = world.enemies.find((e) => !e.dead && e.wyrmId);
    if (wild) return { x: wild.x, z: wild.z, r: 4, fight: true };
    if (wyrmDue && performance.now() < wyrmDue.until) return { x: wyrmDue.x, z: wyrmDue.z, r: 5, fight: true };
    const H = world.wyrmHunt ? world.wyrmHunt(p) : null;
    if (!H) return null;
    if (H.rate <= 1) return guideTo(world, H.home.map((m) => ({ map: m })));
    let best = null, bd = 1e18;
    for (const e of world.enemies) { if (e.dead || !e.wyrmSign) continue; const d = (e.x - p.x) ** 2 + (e.z - p.z) ** 2; if (d < bd) { bd = d; best = e; } }
    return best ? { x: best.x, z: best.z, r: 3, fight: true } : null;
  }
  /** (1.74) The way to the subclass's collection: the meeting, the seed or the X, else the tracked thing's own maps. */
  function collectWay() {
    const p = world.player, C = p && world.troveOf ? world.troveOf(p) : null;
    if (!C) return null;
    const on = world.troveOn;
    if (on && on.spec === C.spec) {
      if (on.kind === 'gale') { const R = on.rings && on.rings[on.i]; return R ? { x: R.x, z: R.z, r: 1.2, fight: true } : null; }
      if (on.kind === 'shade' || on.kind === 'dowse') return null; // hidden: finding it is the point (the shadow, the needle)
      if (on.kind === 'mark') return { x: on.x, z: on.z, r: 7, fight: true }; // to the crowd it hides in, not to it
      return { x: on.x, z: on.z, r: 2.5, fight: true };
    }
    const at = (o) => (world.map && o.map === world.map.id ? { x: o.x, z: o.z, r: 1.2 } : guideTo(world, [{ map: o.map }]));
    if (C.T.method === 'grow' && C.st.seed) return at(C.st.seed);
    if (C.T.method === 'map' && C.st.x) return at(C.st.x);
    const H = world.troveHunt(p);
    if (!H || H.rate > 1) return null; // on its own map: every fight is sign of it
    return guideTo(world, H.home.map((m) => ({ map: m })));
  }
  /** (1.74.29) Ko Ko: "a way to disable auto aim on specific skills (or even all skills) in settings". Is this slot's skill
   *  aimed by hand: all of them (the switch off), or this one skill (by its name, so a form's own skill on the same key
   *  keeps its own choice)? */
  function handAimed(slot) {
    if (settings.autoAim === false) return true;
    const d = slot && world && world.kit ? world.kit[slot] : null;
    if (!d) return false;
    const H = settings.handAim || {};
    if (H[d.name] === true || H[d.name] === false) return H[d.name]; // the player's own choice for it
    return handAimByDefault(d); // (2.15.0) else what the skill is meant for (aim.js HAND_AIM)
  }
  /** (1.74.29) Settings: the hero's own skills that aim themselves, each with its own switch. */
  function renderAimSkills() {
    const box = $('auto-aim-skills');
    if (!box) return;
    const kit = world && world.kit ? world.kit : {};
    const list = SKILL_SLOTS.filter((s) => kit[s] && !kit[s].passive && aimsItself(kit[s]));
    const all = settings.autoAim !== false, H = settings.handAim || {};
    box.classList.toggle('off', !all);
    box.innerHTML = list.length ? `<p class="setting-desc">Each skill of your ${esc((CLASSES[world.cls] || {}).name || 'hero')}'s that aims itself. Untick one to aim it by hand.</p>`
      + list.map((s) => `<label class="aim-skill"><input type="checkbox" data-aimskill="${esc(kit[s].name)}" ${all && !(H[kit[s].name] ?? handAimByDefault(kit[s])) ? 'checked' : ''} ${all ? '' : 'disabled'}><kbd>${esc(slotKey(s) || s.toUpperCase())}</kbd> ${esc(kit[s].name)}</label>`).join('') : '';
  }
  /** (1.73) Where a skill cast at the cursor will really go (it aims itself unless that is turned off): for its preview. */
  function aimedAt(slot, g) {
    if (handAimed(slot) || !world || !world.aimFor || !world.player) return [g.x, g.z];
    const [x, z] = world.aimFor(slot, g.x, g.z);
    return [x, z];
  }
  /** (1.65) Ko Ko: "Tell players to press (D) as a tip when dragons can be caught". A prompt that cannot be missed, with its time running out. */
  function wyrmPrompt(ev) {
    let el = $('wyrm-prompt');
    if (!ev) { if (el) el.classList.remove('on'); return; }
    if (!el) { el = document.createElement('div'); el.id = 'wyrm-prompt'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const W = WYRM_BY_ID[ev.id], mine = world.player && world.player.spec === 'sharpshooter';
    el.style.setProperty('--c', W ? WYRM_COLOR[W.rarity] : '#ffd98a'); el.style.setProperty('--secs', `${ev.secs || WYRM.spentFor}s`);
    el.innerHTML = mine ? `<kbd>${esc((slotKey('b1') || 'D'))}</kbd><span><b>Catch the ${esc(W ? W.name : 'wyrm')}</b><small>It is spent. Cast Circling Wyrm on it before it flies off.</small></span><i></i>` : `<span><b>The ${esc(W ? W.name : 'wyrm')} is spent</b><small>Only a Sharpshooter can catch it.</small></span><i></i>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); popFresh(el);
    clearTimeout(wyrmPrompt.t); wyrmPrompt.t = setTimeout(() => el.classList.remove('on'), (ev.secs || WYRM.spentFor) * 1000);
  }
  let questSeek = null; // (2.6.3) a quest not yet taken, followed from the Guide page: the trail leads to its giver
  function trailFrame(now, force) {
    const mid = world && world.map ? world.map.id : null;
    if (mid !== trailMap) { trailMap = mid; force = true; } // a new map: the old way means nothing here
    if (!force && now < trailAt) return;
    trailAt = now + 350;
    const off = settings.questTrail === false || !world || world.mode !== 'explore' || world.trial || mode !== 'play' || !world.player || world.player.dead || opening.active || sceneOn; // (2.6.3) the opening's light leads alone (ChatGPT's first-hour review: the quest's trail competed with it), and a scene holds still
    let t = null, id = null;
    if (questSeek && world && world.player) {
      const st = world.player.quests[questSeek];
      if (st && st.s !== 'done') { const q = questSeek; questSeek = null; questPins.follow('q:' + q); hud.trackHtml = null; }
      else if (st || !world.questOpen(questSeek)) questSeek = null;
    }
    // (2.6.3) a tutorial that walks you somewhere for its quest (the angler's to the water): that quest leads the line
    if (!off && tutor.active) {
      const tq = Object.keys(QUEST_TEACHES).find((q) => QUEST_TEACHES[q] === tutor.active && world.questState(q) === 'active');
      if (tq) { t = guideTarget(world, tq); if (t) id = tq; }
      // the job advancement's guide walks you to your instructor: the line goes there too (not to Wren's "Someone by the
      // Well", which only sends you on to them)
      const mid = tutor.active === 'jobadv' && Object.keys(NPCS).find((k) => NPCS[k].masterCls === world.cls);
      if (!t && mid && !(world.player.quests && Object.keys(world.player.quests).some((q) => /^job\d_/.test(q) && world.questState(q) === 'active'))) {
        t = guideTo(world, [{ map: NPCS[mid].map || 'town', npc: mid }]);
        if (t) id = 'jobadv';
      }
    }
    if (!off && !t && questSeek) {
      const giver = world.questTaker(QUESTS[questSeek].giver);
      t = NPCS[giver] ? guideTo(world, [{ map: NPCS[giver].map || 'town', npc: giver }]) : null;
      if (t) id = '+' + questSeek;
    }
    if (!off && !t) {
      for (const q of hud.trailQuests || []) {
        // (2.6.3) a quest not taken yet (the next job's, shown in Focus) leads to whoever gives it, not to where it will
        // send you: the line went "On to Greenwood Trail" while the tracker said "talk to Dame Ysolde"
        if (QUESTS[q] && !world.player.quests[q] && world.questOpen(q)) {
          const g = world.questTaker(QUESTS[q].giver);
          t = NPCS[g] ? guideTo(world, [{ map: NPCS[g].map || 'town', npc: g }]) : null;
          if (t) { id = '+' + q; break; }
          continue;
        }
        t = guideTarget(world, q);
        if (t) { id = q; break; }
      }
      if (!t && !(hud.trailQuests || []).some((q) => QUESTS[q] && QUESTS[q].cat === 'main')) {
        // nothing main on: whoever has the next main quest to give (the first open one, in story order)
        const am = hud.autoMain && hud.autoMain.slice(2), next = am && QUESTS[am] && world.questOpen(am) && NPCS[world.questTaker(QUESTS[am].giver)] ? am : QUEST_IDS.find((q) => QUESTS[q].cat === 'main' && !QUESTS[q].repeat && world.questOpen(q) && NPCS[QUESTS[q].giver] && world.npcHere(QUESTS[q].giver)); // (2.6.3) the tracker's next step first (a job's trial before the story: the line led to Wren while the tracker said the Second Job)
        if (next) {
          const giver = world.questTaker(QUESTS[next].giver);
          t = guideTo(world, [{ map: NPCS[giver].map || 'town', npc: giver }]);
          if (t) id = '+' + next;
        }
      }
    }
    // (1.29) a second trail, in the side quest's colour: the one pinned for you, while the main quest has the first
    // (or the main quest's, while you follow that one); and with no quest to follow, the map to grow stronger on
    let t2 = null, id2 = null;
    const isMain = (x) => !!x && (x[0] === '+' || (QUESTS[x] && QUESTS[x].cat === 'main'));
    if (!off) {
      const pick = hud.autoPick ? hud.autoPick.slice(2) : null, main = hud.autoMain ? hud.autoMain.slice(2) : null;
      const other = pick && id === pick ? main || (hud.trailQuests || []).find((q) => isMain(q)) : pick && isMain(id) ? pick : null;
      void other; // (2.6.6) the second trail is gone; Focus's other quest is in the tracker
      if (!t && hud.trailTrain) { t = guideTo(world, [{ map: hud.trailTrain }]); if (t) id = 'train'; }
    }
    // (1.37) never without a way: with nothing else to follow, the nearest thing to fight, or the way on
    // (1.65) the wyrm hunt: a wild wyrm on the map comes before anything; otherwise it takes the place of "the nearest thing to fight"
    if (!off) { const wild = world.enemies.some((e) => !e.dead && e.wyrmId) || (wyrmDue && performance.now() < wyrmDue.until); if (wild || !t) { const w = wyrmWay(); if (w) { t = w; id = 'wyrm'; } } }
    // (1.74) the subclass's collection: a meeting here now, or the row you clicked to follow, comes first; pinned, it
    // takes the place of "fight what is near" (Ko Ko: "showing players what the dotted guide is bringing them")
    if (!off && world.player && world.player.spec !== 'sharpshooter') {
      const cw = hud.trailCollect, here = world.troveOn && world.troveOn.spec === world.player.spec;
      if (here || (cw && cw.followed) || (!t && cw && cw.pinned)) { const w = collectWay(); if (w) { t = w; id = 'collect'; } }
    }
    // (1.102) Ko Ko: "make the guide temporarily lead to important events on the map like collection rare spawns".
    // A meeting or a wild wyrm already takes the line (above). A world event on this map (a Breach, a meteor, a shrine)
    // takes it too while it lasts, unless a meeting is on; the quest's own way stays, as the second line.
    if (!off && world.happening && world.happening.x != null && id !== 'wyrm' && !(id === 'collect' && world.troveOn)) {
      const ev = world.happening;
      if (t && !t2 && id && id !== 'collect' && id !== 'train') { t2 = t; id2 = id; }
      t = { x: ev.x, z: ev.z, r: Math.max(2, (ev.r || 6) * 0.5), fight: true }; id = 'event';
    }
    let fb = null;
    if (!off && !t) { fb = guideFallback(world); if (fb) { t = fb; id = fb.fight ? 'fight' : 'onward'; } }
    const p = world && world.player;
    // there: nothing to follow. (2.6.6) Ko Ko: "it keep disappearing sometimes". Fighting at the edge of a quest's area
    // stepped in and out of it, and the trail and its marker blinked off and on each time; once there, it stays there
    // until you are 3 m clear of it
    const there = (x) => {
      if (!x || !p) return false;
      const d = Math.hypot(x.x - p.x, x.z - p.z), r = x.r || 2;
      if (d < r + 0.5) { trailArrive = { x: x.x, z: x.z }; return true; }
      return !!trailArrive && Math.hypot(trailArrive.x - x.x, trailArrive.z - x.z) < 1.5 && d < r + 3.5;
    };
    // (2.6.3) where it leads, marked (renderer.stepBeacon): a beacon there, and an arrow at the screen's edge while it is
    // out of sight. Over someone to talk to it stays when you are beside them (a quest to take or hand in is a talk away).
    {
      const bt = t && !off ? t : null;
      const close = bt && there(bt);
      // (2.6.5) Ko Ko: "there should be icons like a sword icon rather than words like fight here on the guide,
      // otherwise players may feel too hand held". The edge arrow shows an icon; the words stay as its tooltip.
      let label = '', icon = 'go';
      if (bt) {
        if (bt.npc && NPCS[bt.npc]) { label = NPCS[bt.npc].name; icon = 'talk'; }
        else if (bt.gate) { label = 'Waygate'; icon = 'gate'; }
        else if (bt.stone) { label = 'Waystone'; icon = 'gate'; }
        else if (bt.portal && MAPS[bt.portal]) { label = MAPS[bt.portal].name; icon = 'gate'; }
        else if (bt.fight || bt.foe) { label = 'Fight here'; icon = 'fight'; }
        else if (bt.onward) label = bt.onward;
        else { const q = id && QUESTS[String(id).replace('+', '')]; label = q ? q.name : ''; }
      }
      const colB = bt ? GUIDE_COL : null; // (2.6.6) one colour for every kind of target (it was gold, blue, purple or orange, unexplained)
      renderer.setBeacon(bt && (!close || bt.npc) ? { x: bt.x, z: bt.z, npc: !!bt.npc, close: !!close, label, icon, col: colB } : null);
    }
    trailNow = !off && t && !there(t) ? { t, id } : null; // (2.14.6) for Walk there
    walkBtn();
    if (there(t)) t = null;
    if (there(t2)) t2 = null;
    guideSwitch(off, id, t, fb);
    const on = t ? id : null, on2 = null; // (2.6.6) no second trail
    if (hud.trailOn !== on || hud.trailOn2 !== on2) { hud.trailOn = on; hud.trailOn2 = on2; hud.trackHtml = null; }
    const colOf = () => GUIDE_COL; // (2.6.6) one colour
    // (2.6.6) Ko Ko: "the current 2 arrow system is too confusing to know where to go ... the 2 different colors are
    // also not explained". One trail: what Focus heads (or the event, meeting or wyrm that takes its place for a while).
    renderer.setTrail(null, null, 1);
    if (!t) return renderer.setTrail(null);
    renderer.setTrail(guidePath(world, t), colOf(id));
    // (1.33.1) and the stone or gate the trail ends on says where it goes on: "Waystone · your quest: travel to Haven"
    {
      const dn = t && (t.stone || t.gate) && MAPS[t.stone || t.gate] ? MAPS[t.stone || t.gate].name : null;
      for (const el of document.querySelectorAll('.plabel.way')) {
        // (1.52.2) Ko Ko: "the echo ring should only mention a quest that requires going into the echo ring, not repeat
        // every quest like the waygate". The Ring's label, and the Verge's crossings, shared the Waygate's class and
        // so its note. The Ring now speaks only for a quest that asks for a wave in it.
        if (el.classList.contains('ring')) {
          const q = QUESTS[String(id).replace('+', '')], st = q && world.questState(q.id || String(id).replace('+', ''));
          const wave = q && q.goal && q.goal.wave && st === 'active' ? q.goal.wave : 0;
          const want = 'The Echo Ring <kbd>Right-click</kbd>' + (wave ? ` · your quest: reach wave ${wave}` : '');
          if (el.dataset.want !== want) { el.dataset.want = want; el.innerHTML = want; }
          el.classList.toggle('quest', !!wave);
          continue;
        }
        if (!el.dataset.base) el.dataset.base = el.textContent;
        const plainGate = el.className.trim() === 'plabel way' || el.className.trim() === 'plabel way quest'; // the Waygate itself
        const mine = dn && (el.classList.contains('stone') ? !!t.stone : !!t.gate && plainGate);
        const lead = id === 'train' ? 'to grow stronger' : id === 'fight' || id === 'onward' ? 'the way on' : 'your quest'; // (1.52.2) it said "your quest" for all three
        const want = mine ? `${el.dataset.base} · ${lead}: travel to ${dn}` : el.dataset.base;
        if (el.textContent !== want) el.textContent = want;
        el.classList.toggle('quest', !!mine);
      }
    }
  }
  // (1.29) the level the next main quest waited on has come
  hud.onMainOpen = (id) => {
    const q = QUESTS[id];
    if (!q || !world || !world.player) return;
    const giver = world.questTaker ? world.questTaker(q.giver) : q.giver;
    const who = NPCS[giver] ? `${NPCS[giver].name} in ${townOf(giver)}` : 'Haven';
    setTimeout(() => hud.banner(`The story goes on: ${q.name}`, `Level ${world.player.level}: ${who} has it for you. The trail shows the way.`), 3000); // (after the level-up's own)
  };
  hud.onTrail = () => trailFrame(performance.now(), true);
  hud.scopeOf = (w) => (realmOn ? `realm:${w.cls}` : `${net && net.server ? 'on' : 'off'}:${w.cls}`); // (1.27.3) whose pins the tracker shows ((2.12.0) the Test Realm's own)

  function shoulderFrame() {
    const t = world && world.tide;
    const mine = !!(t && t.state === 'on' && !world.keepVisit);
    const inKeep = !!(world && world.map && world.map.id === 'wishkeep');
    const walk = inKeep && !!(world.player && world.player.keepWalk) && !(t && t.state === 'on'); // (0.91) walking the keep (K since 1.16.2; was V)
    const pos = inKeep && !world.keepVisit && !!(world.player && world.player.possess); // (0.92) in the Seraph
    const on = ((mine && t.inc > 0) || walk || pos) && mode === 'play';
    const view = on || (walk && mode === 'gear'); // (1.13.8) walking the keep, the Gear window opens over the same view (try cosmetics on and see them)
    if (pos !== shoulderPos) {
      // (0.92) the Seraph's kit on the bar (a friend's screen learns of it from the snapshot), its body on screen
      shoulderPos = pos;
      if (world.recalcMods) world.recalcMods();
    }
    const chan = mine && t.chan != null;
    renderer.shoulder.on = view;
    if (walk && mode === 'gear') renderer.frameHero = true; // (1.13.8) the hero moved left of the Gear window, in plain sight
    else if (renderer.frameHero && mode !== 'gear') renderer.frameHero = false;
    if (!shoulderUi) {
      shoulderUi = document.createElement('div');
      shoulderUi.id = 'shoulder-ui';
      shoulderUi.innerHTML = '<div class="xhair"></div><button class="sh-walk" type="button">Walk the keep <kbd>K</kbd></button><button class="sh-pos" type="button">Possess the Seraph <kbd>Y</kbd></button><div class="sh-target"><b></b><i><u></u></i></div><div class="sh-tip"></div><div class="sh-pill"><span class="sh-pillk">Hold <kbd>H</kbd> for controls</span><span class="sh-altk">The mouse is yours: let go of <kbd>Alt</kbd> to look again</span></div><div class="sh-keys"><h5>Controls <small>(hold <kbd>H</kbd>)</small></h5><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move · mouse looks</div><div><b>Hold left click</b> strike · <kbd>Tab</kbd> next target</div><div><kbd>Q</kbd><kbd>E</kbd><kbd>R</kbd> skills · <kbd>Shift</kbd> dash</div><div>Double-tap a direction: <span class="sh-dodge">roll</span> · <kbd>Space</kbd> parry</div><div><kbd>Ctrl</kbd> or <kbd>Caps</kbd> <span class="sh-pace">walk</span></div><div>Wheel: zoom in or out · <kbd>F</kbd> look at your hero</div><div>Hold <kbd>Alt</kbd> for the mouse</div><div class="sh-posk"><kbd>Y</kbd> leave the Seraph</div><div class="sh-posin"><kbd>Y</kbd> take up the Seraph</div><div class="sh-nightk">Hold <kbd>N</kbd> to call the night · <kbd>[</kbd> <kbd>]</kbd> its level</div><div class="sh-stop"><kbd>K</kbd> back above</div></div><div class="sh-night"><b></b><i><u></u></i><small>keep holding <kbd>N</kbd> · let go to stop</small></div><div class="sh-chan"><b>Gathering aura</b><span class="sh-pct"></span><i><u></u></i><small><kbd>R</kbd> again to land now (less aura)</small></div><div class="sh-compass"><div class="sh-cstrip"></div><div class="sh-cmark"></div></div><div class="sh-heroes"></div>';
      document.body.appendChild(shoulderUi);
      shoulderUi.querySelector('.sh-walk').addEventListener('click', () => input.toggleWalk());
      shoulderUi.querySelector('.sh-pos').addEventListener('click', () => input.togglePossess()); // (0.92)
    }
    document.body.classList.toggle('shoulder-on', on);
    shoulderUi.classList.toggle('on', on);
    shoulderUi.classList.toggle('walk', walk);
    shoulderUi.classList.toggle('pos', pos);
    const canPos = inKeep && !world.keepVisit && !pos && !!(world.player && world.player.keep && world.player.keep.statue) && mode === 'play';
    shoulderUi.classList.toggle('can-pos', canPos && !(t && t.state === 'on'));
    // (0.91) between nights in a keep: the offer to walk it over your shoulder
    shoulderUi.classList.toggle('can-walk', inKeep && !walk && !pos && !(t && t.state === 'on') && mode === 'play'); // (0.98: not from inside the Seraph)
    shoulderUi.classList.toggle('chan', chan);
    shoulderUi.classList.toggle('free', on && !input.locked());
    // (0.89) the soft lock: its frame at the top, and the crosshair turns gold
    const lockOn = on && input.softId != null ? world.enemies.find((e) => e.id === input.softId && !e.dead) : null;
    shoulderUi.classList.toggle('locked', !!lockOn);
    shoulderUi.classList.toggle('boss-lock', !!(lockOn && lockOn.def && lockOn.def.boss && !$('boss-box').classList.contains('hidden'))); // (0.98)
    if (on) {
      const dc = world.player.dodgeCd || 0; // (0.89) the roll's cooldown
      const dEl = shoulderUi.querySelector('.sh-dodge');
      dEl.textContent = dc > 0 ? `roll ${dc.toFixed(1)}s` : 'roll';
      dEl.classList.toggle('cool', dc > 0);
    }
    if (lockOn) {
      shoulderUi.querySelector('.sh-target b').textContent = (lockOn.def && lockOn.def.name) || 'The Unmade';
      shoulderUi.querySelector('.sh-target u').style.width = `${Math.max(0, Math.round((lockOn.hp / lockOn.maxHp) * 100))}%`;
    }
    if (chan) {
      const a = Math.min(1, t.chan / INCARNATE.chan);
      shoulderUi.querySelector('.sh-pct').textContent = ` ${Math.round(a * 100)}%`;
      shoulderUi.querySelector('.sh-chan u').style.width = `${Math.round(a * 100)}%`;
      shoulderUi.querySelector('.sh-chan small').style.visibility = t.chan >= INCARNATE.chanMin ? 'visible' : 'hidden';
    }
    // (0.94) over the shoulder the mouse is caught at once (no click needed), and let go when it ends (not in
    // the moment between a key and the world answering it)
    if (on && !shoulderWas && !input.locked() && !input.altFree) input.lock();
    if (on && (!shoulderWas || pos !== helpPos)) shoulderSince = performance.now(); // (0.99) the controls show a moment (again on taking up the Seraph or leaving it), then fold away
    helpPos = pos;
    shoulderUi.classList.toggle('help', on && (helpHeld || performance.now() - shoulderSince < 7000));
    shoulderWas = on;
    if (!on && !chan && input.locked() && performance.now() - (input.lockAt || 0) > 500) input.unlock();
    shoulderUi.classList.toggle('alt', on && !!input.altFree);
    document.body.classList.toggle('sh-alt', on && !!input.altFree);
    const kp = world.player && world.player.keep;
    shoulderUi.classList.toggle('has-seraph', inKeep && !world.keepVisit && !!(kp && kp.statue) && !pos);
    shoulderUi.classList.toggle('can-night', inKeep && !world.keepVisit && !!kp && !(t && t.state === 'on'));
    // (0.94) a held N: the night, filling
    const nk = on ? input.nightHoldK() : null;
    const nEl = shoulderUi.querySelector('.sh-night');
    nEl.classList.toggle('on', nk != null);
    if (nk != null) {
      const k = world.player.keep;
      nEl.querySelector('b').textContent = `Calling Night ${k ? k.night || Math.min(NIGHT.max, (k.nightMax || 0) + 1) : ''}…`;
      nEl.querySelector('u').style.width = `${Math.round(nk * 100)}%`;
    }
    if (on) compassFrame();
    const walkEl = shoulderUi.querySelector('.sh-pace');
    if (walkEl) walkEl.textContent = world.player && world.player.walkPace ? 'run' : 'walk';
  }
  let keepClockAt = 0; // (0.82.1)
  /** (0.82) The Armory: the gear window, on its Heroes tab. */
  function openArmory() {
    inventory.tab = 'heroes';
    setMode('gear');
  }
  let ringInfoOpen = false;

  /** The Starwell after the Asker (0.45): the ending's choice. */
  function renderWell() {
    const p = world.player;
    const glass = (p.misc && p.misc.glass) || 0;
    const seen = p.endings && p.endings.self > 0;
    $('talk-role').textContent = 'Where the star came down';
    $('talk-name').textContent = 'The Starwell';
    $('talk-keys').classList.add('hidden');
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-line').textContent = talkNote || (glass ? WELL.first : WELL.noGlass);
    const alone = !net || !!net.server; // (0.55.2) on the server, the Unwish is yours alone
    const add = (label, text, on, cls) => {
      const el = document.createElement('div');
      el.className = 'quest well-choice';
      el.innerHTML = `<p>${esc(text)}</p>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = cls;
      btn.textContent = label;
      btn.disabled = !on;
      el.appendChild(btn);
      list.appendChild(el);
      return btn;
    };
    const self = add(alone ? 'Unwish yourself' : 'Unwish yourself (alone only: leave the party first)', WELL.self, glass > 0 && alone, 'primary');
    self.addEventListener('click', () => { setMode('play'); applyNow({ type: 'unwish', choice: 'self' }); });
    // (0.66) "Take her place" (New Game+) is withdrawn for now: it pulled the story somewhere it should
    // not go yet. Heroes who already took it keep their New Game+.
    void seen;
  }

  /** The credits (0.45): after the Unwish, then home. */
  function rollCredits(first) {
    const box = $('credits');
    const inner = $('credits-roll');
    inner.innerHTML = CREDITS.map(([h, t]) => (h ? `<h3>${esc(h)}</h3><p>${esc(t)}</p>` : `<p class="beat">${esc(t)}</p>`)).join('');
    box.classList.remove('hidden');
    inner.style.animation = 'none';
    void inner.offsetWidth;
    inner.style.animation = '';
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      box.classList.add('hidden');
      applyNow({ type: 'travel', to: 'town' });
      hud.banner(first ? 'After the wish' : 'Unwished, again', 'Haven is waiting. The world goes on.');
    };
    box.onclick = end;
    setTimeout(end, 44000);
  }

  function renderAltar() {
    if (world.map && world.map.id === 'starwell') return renderWell();
    const p = world.player;
    const alt = world.bossAltar();
    $('talk-role').textContent = 'Where the boss stood';
    $('talk-name').textContent = alt ? alt.name : 'The altar';
    const list = $('talk-quests');
    list.innerHTML = '';
    $('talk-keys').classList.add('hidden');
    if (!alt) {
      $('talk-line').textContent = 'Something already stands here.';
      return;
    }
    const sig = (p.misc && p.misc.sigil) || 0;
    const beaten = (world.heroes[0].player.bossKills[alt.type] || 0);
    const after = REMNANT.after;
    $('talk-line').textContent = talkNote || (beaten < after
      ? `The stones are cold. Its Remnant only answers once the boss has been beaten ${after} times (${beaten} so far${world.party ? ', by the party leader' : ''}).`
      : `The rune hums under your feet. A Remnant Sigil pressed in here would call up its Remnant now. You have ${sig}. Storied enemies and world events sometimes drop them.`);
    const el = document.createElement('div');
    el.className = 'quest';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = sig > 0 && beaten >= after ? 'primary' : 'ghost';
    btn.textContent = sig > 0 ? 'Press in a Remnant Sigil' : 'You have no Remnant Sigil';
    btn.disabled = !(sig > 0) || beaten < after;
    btn.addEventListener('click', () => { setMode('play'); applyNow({ type: 'summonRemnant' }); });
    el.appendChild(btn);
    list.appendChild(el);
  }

  /** (1.7) The faces that have portraits (assets/portraits, rendered from each person's own model). */
  const PORTRAITS = new Set(['hs_tove', 'la_wend', 'lr_mirren', 'sg_dalia', 'cw_bran', 'cw_odo', 'hs_arne', 'la_corin', 'sg_nilo', 'wb_corrin', 'wb_tam', 'cw_hesta', 'cw_marta', 'hs_ingrid', 'hs_sunna', 'la_ansel', 'la_ilse', 'sg_sefa', 'wb_brisa', 'lr_osk', 'lr_pell', 'sg_tavi', 'wb_marlo', 'lr_hush', 'rowan', 'ilse', 'juni', 'sorrel', 'corve', 'linnet', 'dace', 'thessaly', 'benno', 'hesta', 'wren', 'bram', 'odile', 'pip', 'lark', 'tomas', 'merchant', 'vesper', 'm_warrior', 'm_archer', 'm_rogue', 'm_mage',
    // (2.17.0) the fifty-one who had no model until now (render/creatures.js), in their own colours
    'merrow', 'aldo', 'registrar', 'gw_hobb', 'th_wenna', 'fn_mabry', 'rd_corwin', 'ch_hale', 'og_fennick', 'fr_tamsin', 'tn_ide', 'dn_rasha', 'gf_vell', 'ln_dorrit', 'sp_wynn', 'tt_brask', 'mw_ilka', 'gl_senna', 'ds_callum', 'bm_harl', 'bm_ysolde', 'bm_corra', 'bm_gannet', 'sw_alder', 'sw_tilde', 'sw_brock', 'sw_fern', 'bh_maud', 'bh_oswin', 'bh_nell', 'bh_cob', 'ls_greta', 'ls_peck', 'ls_wick', 'ls_hob', 'st_ilka', 'st_jory', 'st_vesna', 'st_tam', 'tn_marek', 'tn_sabine', 'tn_bastian', 'tn_pira', 'mc_ren', 'mc_suki', 'mc_daro', 'mc_yun', 'rc_kesh', 'rc_tor', 'rc_ama', 'rc_gall']); // (1.30) the masters; (1.31) one instructor a class
  // (1.7) Story moments (story.js MOMENTS): lines in portrait dialogue at the bottom of the screen, one after
  // another; the game carries on behind them. Each line stays long enough to read, or a click moves on.
  const momentQ = [];
  let momentT = null;
  const momentsSeen = new Set();
  /** (1.11.5) Quests whose ':start' scene happens in the boss's room (played on arrival there, not on accepting). */
  const AT_BOSS = new Set(['l2_seneschal', 'l2_regent', 'l3_clockless', 'l3_maelis', 'l4_first', 'l4_kept']);
  const bossHere = (id) => !!(world.map && MAPS[world.map.id] && QUESTS[id] && MAPS[world.map.id].boss === QUESTS[id].goal.boss);
  let afterMoments = null; // (1.13.8) what to do once the scene playing now has ended
  /**
   * (14 Dec) Story scenes. Ko Ko: "I would like conversations to become more natural. Sometimes the npc is talking with
   * their pop up dialog, but the player may not care. I think during these dialog scenes, all the nearby mobs should be
   * removed (to remove distractions), and the player should path to the talking NPC during auto pilot, where they won't
   * be able to move their characters until the dialog is over". So a scene: the foes near are cleared away (the world's
   * `scene`), the hero walks to whoever speaks first if they are on this map, and each line waits for a click (or Space,
   * Enter, G) until the last; only then can the hero move again.
   */
  let sceneOn = false, sceneWait = null;
  /**
   * (14 Dec) Ko Ko: "just like maplestory ... they only do that once players turn in a quest rather than suddenly". A
   * quest's scene for being done plays where it is done only after a boss (the fall is the scene); otherwise it waits
   * for the hand-in, and plays when its giver is talked to (readyScene), before their panel opens.
   */
  const readyHere = (id) => !!(QUESTS[id] && QUESTS[id].goal && QUESTS[id].goal.boss);
  function readyScene(npcId, then) {
    const id = Object.keys(QUESTS).find((q) => QUESTS[q].giver === npcId && world.questState(q) === 'ready' && !readyHere(q) && MOMENTS[`${q}:ready`] && !momentsSeen.has(`${q}:ready`));
    if (!id) return false;
    playMoment(`${id}:ready`, then);
    return true;
  }
  let scenePassive = false; // (a few lines said in the middle of a fight: shown as before, nothing held)
  function playMoment(key, after = null, passive = false) {
    if (!MOMENTS[key] || momentsSeen.has(key)) { if (after) after(); return; }
    momentsSeen.add(key);
    if (after) afterMoments = after;
    if (passive && !sceneOn) { scenePassive = true; momentQ.push(...MOMENTS[key]); if (!momentT) nextMoment(); return; }
    playLines(MOMENTS[key]);
  }
  /** A scene of lines ([who, text]), as playMoment's. */
  function playLines(lines) {
    momentQ.push(...lines);
    if (!sceneOn) startScene();
  }
  function startScene() {
    sceneOn = true;
    world.command({ type: 'stop' });
    world.command({ type: 'scene', on: true });
    document.body.classList.add('in-scene');
    if (mode !== 'play') setMode('play');
    const who = momentQ.map((l) => l[0]).find((w) => w && npcSpot(w));
    const spot = who ? npcSpot(who) : null, p = world.player;
    const d = spot ? Math.hypot(p.x - spot.x, p.z - spot.z) : 0;
    if (spot && d > 3) {
      // the walk to them, then the first line (or once the walk should have been done, wherever the hero has got to)
      const stand = 2.4;
      world.command({ type: 'move', x: spot.x + ((p.x - spot.x) / d) * stand, z: spot.z + ((p.z - spot.z) / d) * stand });
      sceneWait = { x: spot.x, z: spot.z, t: 0, cap: 3 + d / 3 }; // (the walk's own time, and some)
      return;
    }
    nextMoment();
  }
  /**
   * (14 Dec) After the opening, in Haven (offline at once, online once the server's Haven is there): Pip calls out, and
   * Wren's scene plays (the hero walks to her, held still), then her panel opens with the first quest. Once.
   */
  let wrenCallT = 0;
  function wrenCallTick(dt) {
    if (!settings.wrenCall || opening.active || mode !== 'play' || sceneOn || (loading && loading.open) || !world || !world.map || world.map.id !== 'town') { wrenCallT = 0; return; }
    if (world.questState('road')) { settings.wrenCall = false; storeSettings(settings); return; }
    if (!wrenCallT) wrenCallT = performance.now(); // (real time, however slow the frames)
    if (performance.now() - wrenCallT < 1200 || !npcSpot('wren')) return;
    settings.wrenCall = false;
    storeSettings(settings);
    const caller = npcSpot('pip') ? 'pip' : 'wren';
    hud.say(renderer, npcSpot(caller), speakerName(caller), caller === 'pip' ? "Hey! You! Elder Wren's been asking after you all morning!" : 'There you are! Over here, love.', 3.2);
    sfx.ui();
    later(1700, () => playLines([
      ['wren', "There you are, love. Bram said you'd be along once he'd finished putting you through your paces."],
      ['wren', "Come here a moment. There's something I've been meaning to ask you."],
    ]));
    afterMoments = () => { talkTo = 'wren'; talkNote = ''; setMode('talk'); };
  }
  /** Each frame: the walk to the speaker (sceneWait), then the lines. */
  function sceneTick(dt) {
    if (!sceneWait) return;
    const p = world.player;
    // (2.14.7) the world's time, not the clock's: on a slow machine (or a slow frame) the walk takes longer in real
    // time, and the lines started with the hero still five metres off (test/scenes.py); the world's time is the walk's own
    if (sceneWait.at == null) sceneWait.at = world.time;
    sceneWait.t = world.time - sceneWait.at;
    const there = Math.hypot(p.x - sceneWait.x, p.z - sceneWait.z) <= 3.2;
    if (there || sceneWait.t > sceneWait.cap) { sceneWait = null; if (there) world.command({ type: 'stop' }); nextMoment(); }
  }
  function endScene() {
    sceneOn = false; sceneWait = null;
    document.body.classList.remove('in-scene');
    world.command({ type: 'scene', on: false });
  }
  function nextMoment() {
    clearTimeout(momentT);
    momentT = null;
    const el = $('moment');
    const line = momentQ.shift();
    if (!line) {
      el.classList.remove('on');
      scenePassive = false;
      if (sceneOn) endScene();
      if (afterMoments) { const f = afterMoments; afterMoments = null; later(300, f); } // (1.13.8) e.g. a quest's "Done" after its scene
      return;
    }
    const [who, text] = line;
    const n = who ? NPCS[who] : null;
    el.classList.toggle('narration', !n);
    $('moment-name').textContent = n ? n.name : '';
    $('moment-line').textContent = text;
    if (n && PORTRAITS.has(who)) setFace($('moment-face').querySelector('img'), `portraits/${who}.webp`);
    $('moment-face').style.visibility = n && PORTRAITS.has(who) ? '' : 'hidden';
    el.classList.add('on');
    popFresh(el); // (1.73) each line stays its first second (a click meant for the fight does not skip it)
    if (n && npcSpot(who)) hud.say(renderer, npcSpot(who), n.name, text.length > 90 ? text.slice(0, 88) + '…' : text, 3.5); // (14 Dec) over their head too
    // (14 Dec) a line waits to be read: no timer (the scene holds the hero still until the last one)
    if (sceneOn) world.command({ type: 'scene', on: true }); // (and the world keeps the scene on while it is read)
    else if (scenePassive) momentT = setTimeout(nextMoment, 3200 + text.length * 45);
  }
  // (2.6.3) Ko Ko: "the guide to elder wren can bug out if the player clicks out". Esc in a scene opened the pause menu
  // over it (the scene then held the hero still behind the menu, and Wren's window never came). In a scene now: Esc skips
  // to its end (what comes after it still comes: Wren's window), and no other key opens a window over it.
  function skipScene() { if (!sceneOn) return; momentQ.length = 0; sceneWait = null; nextMoment(); }
  // (2.6.9) Esc during a tutorial, with no window open, twice skips it (its card says "Skip tutorial"). It opened the
  // pause menu behind the card instead, and the tutorial went on over the menu. With a window open, Esc closes the window as ever
  // (a tutorial that goes on after the window, like the first quest's, carries on).
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || sceneOn || !tutor.active || mode !== 'play') return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    e.preventDefault(); e.stopPropagation();
    // twice to skip: one Esc meant for a window that had just closed must not throw a tutorial away
    const skip = document.querySelector('#tutor .tu-skip');
    if (escSkipArm && performance.now() - escSkipArm < 2500) { escSkipArm = 0; tutor.skip(); return; }
    escSkipArm = performance.now();
    if (skip) { const t = skip.textContent; skip.textContent = 'Esc again to skip'; skip.classList.add('armed'); later(2500, () => { if (skip.isConnected) { skip.textContent = t; skip.classList.remove('armed'); } }); }
  }, true);
  let escSkipArm = 0;
  addEventListener('keydown', (e) => {
    if (!sceneOn) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skipScene(); return; }
    if (sceneWait || !$('moment').classList.contains('on')) { if (!/^F\d+$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); } return; }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'g' || e.key === 'G') { e.preventDefault(); e.stopPropagation(); if (!popTooSoon($('moment'))) nextMoment(); }
    else if (!/^F\d+$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  $('moment').addEventListener('click', () => { if (!popTooSoon($('moment'))) nextMoment(); }); // (1.73) a line stays its first second
  /**
   * (1.65) Ko Ko: "npc dialog photo has the incorrect image for a split second, before correcting itself". The picture
   * element kept the last speaker's face until the new file arrived. It is hidden now until its own picture has loaded.
   */
  function setFace(img, url) {
    if (img.dataset.face === url) return;
    img.dataset.face = url;
    img.style.visibility = 'hidden';
    img.onload = () => { if (img.dataset.face === url) img.style.visibility = ''; };
    img.src = url;
  }
  /** (1.94) A provisioner's goods, at the foot of the talk window: Health Potions to buy, Greater ones to brew. */
  function renderGoods() {
    const list = $('talk-quests'), p = world.player;
    let box = list.querySelector('.goods');
    if (!box) { box = document.createElement('div'); box.className = 'goods'; list.appendChild(box); }
    // (1.100) the shelves: Health and Mana Potions in the two largest sizes sold at your level (fixed amounts, fixed
    // prices), and the elixirs brewed from Wishbloom (a share of your health and mana)
    const herb = useCount(p, 'herb');
    const sold = (sizes) => sizes.filter((id) => USE[id].level <= p.level).slice(-2);
    const ico = (id) => `<i class="use-ico" style="--c:${USE[id].color}" aria-hidden="true"></i>`;
    const buyRow = (id) => {
      const price = potionPrice(id), room = useRoom(p, id), can = Math.min(room, Math.floor(p.gold / price));
      const btn = (n) => `<button type="button" class="${n === 1 ? 'primary' : 'ghost'}" data-buy="${n}" data-id="${id}" ${can >= n ? '' : 'disabled'}>Buy ${n} · ${(price * n).toLocaleString('en-US')} gold</button>`;
      return `<div class="goods-row">${ico(id)}<div><b>${USE[id].name}</b><span>${useSays(id)}</span><em>You carry ${useCount(p, id)}${room <= 0 ? ' · no room for more in your Use tab' : ''}</em></div><div class="goods-btns">${btn(1)}${btn(10)}${btn(50)}</div></div>`;
    };
    const brewRow = (id) => {
      const R = USE[id].brew, ok = p.level >= R.level, can = ok ? Math.floor(herb / R.herb) : 0;
      const btn = (n) => `<button type="button" class="ghost" data-brew="${n}" data-kind="${id}" ${can >= n ? '' : 'disabled'}>Brew ${n}</button>`;
      return `<div class="goods-row">${ico(id)}<div><b>${USE[id].name}</b><span>${useSays(id)} Brewed from ${R.herb === 1 ? 'a Wishbloom' : `${R.herb} Wishbloom`}.</span><em>${ok ? `You carry ${useCount(p, id)}` : `From level ${R.level} (you are ${p.level})`}</em></div><div class="goods-btns">${btn(1)}${btn(5)}</div></div>`;
    };
    box.innerHTML = `<h4 class="goods-h">Potions <small>your gold: ${Math.floor(p.gold).toLocaleString('en-US')} · Wishbloom: ${herb}</small></h4>`
      + [...sold(HP_SIZES), ...sold(MP_SIZES)].map(buyRow).join('') + BREW_IDS.map(brewRow).join('')
      + `<p class="goods-note">Key 1 drinks a health potion and key 2 a mana potion, straight from your Use tab (the bag's second tab). Larger sizes are sold as you level. Wishbloom comes from world events seen through: a meteor, a shrine, a Breach.</p>`;
    if (!box.dataset.bound) {
      box.dataset.bound = '1';
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-buy], [data-brew]');
        if (!b || b.disabled) return;
        applyNow(b.dataset.buy ? { type: 'useBuy', id: b.dataset.id, n: Number(b.dataset.buy) } : { type: 'useBrew', kind: b.dataset.kind, n: Number(b.dataset.brew) });
        renderGoods();
      });
    }
  }
  function renderTalk() {
    const face = $('talk-face');
    if (face) {
      const has = PORTRAITS.has(talkTo);
      face.classList.toggle('hidden', !has);
      if (has) setFace(face.querySelector('img'), `portraits/${talkTo}.webp`);
    }
    if (talkTo === 'merchant') return renderMerchant();
    if (talkTo === 'bounties') return renderBounties();
    if (talkTo === 'altar') return renderAltar();
    if (talkTo === 'delve') return renderDelve();
    if (talkTo === 'ringstones') return renderGauntlet(); // (2.16.0) the Echo Gauntlet, in place of the Ring's waves (renderRingStones kept)
    if (talkTo === 'nightmares') return renderNightmareBoard(); // (1.9.35)
    if (talkTo === 'tomashusk') return renderTomasHusk();
    if (talkTo === 'crack') return renderCrack(); // (1.0) the Verge
    if (talkTo === 'tear') { // (1.7) Lacuna's tear: what it is, as far as anyone can say
      $('talk-role').textContent = world.map && world.map.id === 'tear' ? 'Where the Unbound wait' : 'The Tear Glade';
      $('talk-name').textContent = 'The tear';
      $('talk-keys').classList.add('hidden');
      $('talk-quests').innerHTML = '';
      $('talk-line').textContent = world.questState('l_vesper') === 'done' ? 'It is narrower than it was. Since the day Vesper tore it open it has been closing, a hair at a time, the way a cut closes. If you look into it too long you can still see them: rows of shapes on a grey plain, standing very still. Waiting.' : SIGNS.l_tear.text;
      if (world.map && world.map.id === 'glade') {
        // (1.9.21) the way back to the Verge: through the tear you came by, as a flashback
        $('talk-quests').innerHTML = `<div class="crack-go"><p>It only opens one way. But you came through it, and if you put your hand to it, it gives you that back: the Verge, the way it was the moment before you crossed. It plays out like a memory, and then you are standing there.</p>
          <button type="button" class="primary" id="tear-back">Remember the way back (to the Verge)</button></div>`;
        $('tear-back').addEventListener('click', () => {
          sfx.eternal();
          setMode('play');
          applyNow({ type: 'tearBack' });
        });
      }
      return;
    }
    if (world.keepVisit && (talkTo === 'keepaltar' || talkTo === 'seraph' || talkTo === 'wishes' || String(talkTo).startsWith('hall_') || WORKS[talkTo] || SETTLERS[talkTo])) {
      // (0.82.2) a friend's keep: theirs to tend
      $('talk-role').textContent = "A friend's keep";
      $('talk-name').textContent = `${world.keepVisitOf || 'A friend'}'s Wishkeep`;
      $('talk-keys').classList.add('hidden');
      $('talk-quests').innerHTML = '';
      $('talk-line').textContent = `This keep is ${world.keepVisitOf || 'theirs'}: only they can tend it, raise it and call its night. If they call the night while you are here, you can watch their heroes hold it: in a friend's keep your skills and blows do nothing (no walls, freezes or pulls in their night; it is theirs to win). Your own keep is through the Waygate.`;
      return;
    }
    if (talkTo === 'wishes') return renderKeepBoard(); // (0.80) the Wishkeep
    if (talkTo === 'keepaltar') return renderKeepHearth();
    if (talkTo === 'seraph') return renderSeraph(); // (0.92)
    if (WORKS[talkTo]) return renderKeepWorks(talkTo); // (0.82.1)
    if (String(talkTo).startsWith('hall_')) return renderKeepHall(String(talkTo).slice(5));
    if (SETTLERS[talkTo]) return renderSettler(talkTo);
    if (String(talkTo).startsWith('chapter:')) return renderChapter(String(talkTo).slice(8));
    const npc = NPCS[talkTo];
    if (!npc) return;
    if (npc.masterCls) { if (npc.masterCls === world.cls && world.mode === 'explore') setTimeout(() => teach('jobadv'), 400); /* (setTimeout: `later` is a word of this function's own, below) */ return renderMaster(talkTo, npc); } // (1.24); (1.31) one instructor a class; (15 Dec) the first time: the guide
    $('talk-role').textContent = npc.role;
    $('talk-name').textContent = npc.name;
    const list = $('talk-quests');
    list.innerHTML = '';
    if (npc.provisioner) queueMicrotask(() => { if (talkTo && NPCS[talkTo] === npc) renderGoods(); }); // (1.94) under whatever quests they have, once those are drawn
    let shown = 0, later = null;
    let keyNo = 0;
    // (1.11.5) a reward waiting first, then the main story, then side stories, then the repeatable ones (in the
    // order they were written within each): a new act's quest no longer sits under every older side story
    const rank = (id) => (world.questState(id) === 'ready' ? 0 : QUESTS[id].cat === 'main' ? 1 : QUESTS[id].repeat ? 3 : !world.questState(id) && world.questOutgrown(id) ? 4 : 2); // (2.15.0) outgrown errands last
    const ordered = QUEST_IDS.map((id, i) => [id, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
    for (const id of ordered) {
      const q = QUESTS[id];
      if (q.giver !== (npc.as || talkTo)) continue; // (0.47) Lark keeps Odile's quests
      if (talkTo === 'odile' && world.map && world.map.id === 'hollow' && id !== 'tobin') continue; // in the garden, only her ending
      const st = world.questState(id);
      const open = world.questOpen(id);
      if (!open && !(st === 'active' || st === 'ready')) {
        // Not on offer yet. Remember the next one that only needs more levels.
        if (!st && (!q.after || world.questState(q.after) === 'done') && (later === null || q.level < later)) later = q.level;
        continue;
      }
      shown++;
      const el = document.createElement('div');
      const outgrown = !st && world.questOutgrown(id); // (2.15.0) offered still, but last and marked: little in it for you now
      el.className = 'quest' + (st === 'ready' ? ' ready' : '') + (outgrown ? ' outgrown' : '');
      const need = world.questNeed(q);
      // (1.74.29) Ko Ko: "other people's word should register glimmers retroactively in the count": it always did once
      // taken; now the offer says so too (glimmers already read count from the start)
      const pre = !st && (q.goal.read || q.goal.sign || q.goal.signs) && world.signsFor ? Math.min(need, world.signsFor(q.goal)) : 0;
      const prog = st === 'active' && need > 1 ? ` · ${world.player.quests[id].n}/${need}` : pre > 0 ? ` · ${pre}/${need} already: the ones you have read count` : '';
      const twist = ''; // (1.104) the twist is a step of the list below now
      void prog; // (1.104) the counts are the steps' own
      const offerSteps = questSteps(world, id, q, world.player.quests[id] || null);
      if (pre > 0 && offerSteps[0]) Object.assign(offerSteps[0], { n: pre, note: 'the ones you have read already count' });
      el.innerHTML = `${catBadge(q)}<h4>${esc(q.name)}<small>level ${q.level}${outgrown ? ' · outgrown: little in it for you now' : ''}</small></h4><p>${esc(st === 'ready' ? (id === 'scarf2' && world.player.choices && world.player.choices.scarf === 'walk' ? q.doneAlt : q.done) : st === 'active' && q.waiting ? q.waiting : q.offer)}</p><div class="goal">${questStepsHtml(offerSteps, esc)}</div>${twist}<div class="rewards">Reward: ${rewardText(id)}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      if (st === 'ready') {
        btn.className = 'primary';
        btn.innerHTML = `Take the reward <kbd>${++keyNo}</kbd>`;
        btn.dataset.key = keyNo;
        btn.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'claimQuest', id }); });
      } else if (st === 'active') {
        btn.className = 'ghost';
        btn.textContent = 'In progress';
        btn.disabled = true;
      } else {
        btn.className = 'primary';
        btn.innerHTML = `Accept <kbd>${++keyNo}</kbd>`;
        btn.dataset.key = keyNo;
        btn.addEventListener('click', () => applyNow({ type: 'acceptQuest', id }));
      }
      el.appendChild(btn);
      list.appendChild(el);
    }
    $('talk-keys').classList.toggle('hidden', !keyNo);
    const after = world.afterWish() && npc.after; // (0.45) after the Unwish, Haven talks differently
    if (talkTo === 'odile' && world.map && world.map.id === 'hollow') {
      // An Ending for Tobin (0.47): she is at the heart of the garden
      if (world.questState('tobin') === 'active') {
        $('talk-line').textContent = 'She is kneeling in the moss beside what is left of him, holding his hand. She does not look up. "Sit with us a moment. Then go home."';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'primary';
        b.textContent = 'Sit with them';
        b.addEventListener('click', () => { applyNow({ type: 'meetOdile' }); renderTalk(); });
        $('talk-quests').prepend(b);
        return;
      }
      if (world.questState('tobin') === 'done') {
        const waitingHere = QUEST_IDS.some((id) => QUESTS[id].giver === 'odile' && world.questState(id) === 'ready');
        $('talk-line').textContent = npc.garden + (waitingHere ? ' Anything you did for me, take to Lark at my stall in Haven. She has my notes, and the rewards.' : '');
        return;
      }
    }
    // (1.7) someone a quest sent you to find: ask them home
    if (npc.find) {
      const qid = Object.keys(world.player.quests).find((id) => QUESTS[id] && QUESTS[id].goal.find && QUESTS[id].goal.find.includes(talkTo) && world.questState(id) === 'active');
      $('talk-line').textContent = npc.greet;
      if (qid) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'primary';
        b.textContent = npc.findLabel || 'Walk them home';
        b.addEventListener('click', () => { applyNow({ type: 'findNpc', id: talkTo }); setMode('play'); });
        $('talk-quests').prepend(b);
      }
      return;
    }
    const ch = world.player.choices && world.player.choices.scarf;
    if (talkTo === 'pip' && ch && !shown && !after) { $('talk-line').textContent = npc[ch]; return; }
    if (talkTo === 'registrar') renderRegistrar(list); // (15 Dec) the Name Change Token
    if (talkTo === 'bram' && world.mode === 'explore' && world.anvilOpen()) {
      // (2.5.2) the anvil is its own station by the forge, with its own window (the upgrades, Imprints and the caches)
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'primary'; b.dataset.openAnvil = '1';
      b.textContent = 'Use the anvil';
      b.addEventListener('click', () => setMode('anvil'));
      list.appendChild(b);
    }
    if (npc.bookseller && world.mode === 'explore') renderBooks(list); // (2.5.2) Mastery Books
    // (1.7) people whose words move with the story: the line for the latest of their quests that is behind you
    const told = npc.greetBy && [...npc.greetBy].reverse().find(([q]) => ['ready', 'done'].includes(world.questState(q)));
    $('talk-line').textContent = talkTo === 'tomas' ? (world.player.tomasMet ? npc.idle : npc.greet) : talkNote || (told ? told[1] : after && !shown ? npc.after : shown ? npc.greet : npc.idle + (later !== null && world.player.level < later - 4 ? ` (More at level ${later - 4}.)` : ''));
    if (talkTo === 'tomas' && !world.player.tomasMet) {
      // (0.70.3) once, and marked here at once: online the command goes to the server, and the flag only
      // came back with its next update, so applyNow -> renderTalk -> applyNow sent it again and again
      // (thousands in a moment) until the server closed the connection for flooding.
      world.player.tomasMet = true;
      applyNow({ type: 'metTomas' });
    }
  }

  /**
   * (1.24) A master of Job Advancement. What they say moves with where you are: short of the Wishborne cap, at it (the
   * trial offered), the trial taken, beaten (advance), and after. What the advancement brings is always shown.
   */
  function renderMaster(id, npc) {
    // (1.31) the instructor sets the trial for the subclass you are (or, before you choose, speaks of the first)
    const p = world.player, spec = p.spec && SPECS[p.spec] && SPECS[p.spec].cls === npc.masterCls ? p.spec : specsFor(npc.masterCls)[0], J = JOBS[spec];
    const TR = (npc.trials && npc.trials[spec]) || {};
    const qid = `job_${spec}`, st = world.questState(qid), open = world.questOpen(qid);
    $('talk-role').textContent = npc.role;
    $('talk-name').textContent = npc.name;
    $('talk-keys').classList.add('hidden');
    if (!p.job1) {
      // (1.91) the First Job: the instructor's test, then the class's R, A, S and T all at once
      const q1 = `job1_${npc.masterCls}`, Q1 = QUESTS[q1], s1 = world.questState(q1), st1 = p.quests[q1], need = world.questNeed(Q1);
      $('talk-line').textContent = talkNote || (s1 === 'ready' ? Q1.done : s1 === 'active' ? JOB1_WAITING[npc.masterCls] : Q1.offer);
      const skills = JOB1.slots.map((k) => world.kit[k] ? `<div class="job-perk"><b>${esc(world.kit[k].name)}</b><span class="job-key">${esc((slotKey(k) || k).toUpperCase())}</span><p>${esc(world.kit[k].desc || '')}</p></div>` : '').join('');
      const list = $('talk-quests');
      const state = s1 === 'ready' ? '<p class="job-state ready">The test is passed. Take your First Job, and all four are yours at once.</p>'
        : s1 === 'active' ? `<div class="job-state"><p>The test, on the Greenwood Trail (through Haven's gate), with what you have now:</p>${questStepsHtml(questSteps(world, q1, Q1, st1), esc)}</div>` // (1.104) each condition its own line
        : p.level >= JOB1.level ? '<p class="job-state">The test: a dozen enemies on the Greenwood Trail, with what you have now. Then come back.</p>'
        : `<p class="job-state">Come back at level ${JOB1.level} (you are ${p.level}).</p>`;
      list.innerHTML = `<div class="job-card" style="--job:#e0b040"><div class="job-head"><small>First Job</small><h4>${esc(CLASSES[npc.masterCls].name)}</h4><em>Four skills, all at once.</em></div>${state}<div class="job-perks">${skills}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary';
      btn.textContent = s1 === 'ready' ? 'Take your First Job' : s1 === 'active' ? 'The test is not done yet' : p.level >= JOB1.level ? 'Take the test' : `At level ${JOB1.level}`;
      btn.disabled = s1 === 'active' || (!s1 && !world.questOpen(q1));
      btn.addEventListener('click', () => { talkNote = ''; sfx.ui(); applyNow({ type: s1 === 'ready' ? 'claimQuest' : 'acceptQuest', id: q1 }); renderTalk(); });
      list.appendChild(btn);
      return;
    }
    if (!p.spec && world.specNeedsTrial() && p.level >= CONFIG.SPEC_LEVEL) {
      // (1.98) the Second Job's trial: the instructor names something of their own on the Warden's Keep; then the paths
      const q2 = `job2_${npc.masterCls}`, Q2 = QUESTS[q2], s2 = world.questState(q2), st2 = p.quests[q2], need = world.questNeed(Q2), T = Q2.twist;
      $('talk-line').textContent = talkNote || (s2 === 'ready' ? Q2.done : s2 === 'active' ? Q2.waiting : Q2.offer);
      const paths = specsFor(npc.masterCls).map((id) => `<div class="job-perk"><b>${esc(SPECS[id].name)}</b><p>${esc(SPECS[id].blurb || '')}</p></div>`).join('');
      const list = $('talk-quests');
      const trick = T.affix && AFFIXES[T.affix] ? `<b>${esc(AFFIXES[T.affix].name)}</b>: ${esc(AFFIXES[T.affix].desc)}` : '';
      const state = s2 === 'ready' ? '<p class="job-state ready">The trial is passed. The three paths are open to you.</p>'
        : s2 === 'active' ? `<div class="job-state"><p>The trial, on the Warden's Keep:</p>${questStepsHtml(questSteps(world, q2, Q2, st2), esc)}${trick ? `<p>${trick}</p>` : ''}</div>` // (1.104)
        : `<p class="job-state">The trial: ${need} enemies on the Warden's Keep, and then <b>${esc(T.name)}</b>. Pass it, and you choose your path.</p>`;
      list.innerHTML = `<div class="job-card" style="--job:#e0b040"><div class="job-head"><small>Second Job</small><h4>The trial</h4><em>Then a subclass: its remade skills and its three new ones, all at once.</em></div>${state}<div class="job-perks">${paths}</div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary';
      btn.textContent = s2 === 'ready' ? 'The trial is passed' : s2 === 'active' ? 'The trial is not done yet' : 'Take the trial';
      btn.disabled = s2 === 'active' || (!s2 && !world.questOpen(q2));
      btn.addEventListener('click', () => { talkNote = ''; sfx.ui(); applyNow({ type: s2 === 'ready' ? 'claimQuest' : 'acceptQuest', id: q2 }); renderTalk(); });
      list.appendChild(btn);
      return;
    }
    if (!p.spec && p.path && SPECS[p.path] && SPECS[p.path].cls === npc.masterCls) {
      // (2.13.4) Ko Ko: "Not sure how to feel about class selection, when players have already selected a class from
      // character creation". A hero made for a path (character creation) is not asked again: the 2nd Job makes them that
      // path, as MapleStory's advancement does. Another path stays possible later with a Job Change Token.
      $('talk-line').textContent = talkNote || `You set out already knowing your road. The ${SPECS[p.path].name}'s. Good: knowing is half of it.\n\nThe other half you show me.`;
      const ready = p.level >= CONFIG.SPEC_LEVEL, S = SPECS[p.path];
      const list = $('talk-quests');
      list.innerHTML = `<div class="job-card" style="--job:#e0b040"><div class="job-head"><small>2nd Job</small><h4>${esc(S.name)}</h4><em>${ready ? 'The path you chose when you made your hero.' : `At level ${CONFIG.SPEC_LEVEL} (you are ${p.level}): the path you chose when you made your hero.`}</em></div><div class="job-perk"><p>${esc(S.blurb || '')}</p></div></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary';
      btn.textContent = ready ? `Become a ${S.name}` : `At level ${CONFIG.SPEC_LEVEL}`;
      btn.disabled = !ready;
      btn.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'chooseSpec', id: p.path }); sfx.ui(); if (mode === 'talk') setMode('talents'); });
      list.appendChild(btn);
      return;
    }
    if (!p.spec) {
      // (1.31.2) before you have a subclass (A Path of Your Own): the instructor speaks of the paths, and you choose
      $('talk-line').textContent = talkNote || npc.choose || npc.greet;
      const ready = p.level >= CONFIG.SPEC_LEVEL;
      const paths = specsFor(npc.masterCls).map((id) => `<div class="job-perk"><b>${esc(SPECS[id].name)}</b><p>${esc(SPECS[id].blurb || '')}</p></div>`).join('');
      const list = $('talk-quests');
      list.innerHTML = `<div class="job-card" style="--job:#e0b040"><div class="job-head"><small>Your subclass</small><h4>Three paths</h4><em>${ready ? 'Choose one to shape your skills, your talents and the form your ultimate takes. You can change it later, for gold.' : `Open at level ${CONFIG.SPEC_LEVEL}. You are level ${p.level}.`}</em></div>${paths}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary';
      btn.textContent = ready ? 'See the paths and choose' : `At level ${CONFIG.SPEC_LEVEL}`;
      btn.disabled = !ready;
      btn.addEventListener('click', () => { talkNote = ''; openSpecPick(); }); // (14 Dec) the paths, here
      list.appendChild(btn);
      return;
    }
    const done = !!(p.job && p.job[spec]);
    const line = talkNote || (done ? npc.after : st === 'ready' ? TR.done || npc.after : st === 'active' ? npc.active : open ? npc.greet + '\n\n' + (TR.offer || '') : npc.greet + '\n\n' + npc.early);
    $('talk-line').textContent = line;
    const col = '#' + J.color.toString(16).padStart(6, '0');
    const perks = J.perks.map((k) => `<div class="job-perk"><b>${esc(k.name)}</b><span class="job-key">${esc(k.key === 'passive' ? 'Passive' : k.key)}</span><p>${esc(k.text)}</p></div>`).join('');
    let state = '';
    if (done) state = `<p class="job-state done">You are ${esc(J.name)}.</p>`;
    else if (p.spec !== spec) state = `<p class="job-state">For ${esc(SPECS[spec].name)}s only.</p>`;
    else state = `<p class="job-state">Level ${p.level} of ${JOB_LEVEL}: it comes with the 5th Job, no trial.</p><div class="job-bar"><i style="width:${Math.min(100, (p.level / JOB_LEVEL) * 100).toFixed(1)}%"></i></div>`;
    const list = $('talk-quests');
    list.innerHTML = `<div class="job-card" style="--job:${col}"><div class="job-head"><small>Job Advancement</small><h4>${esc(SPECS[spec].name)} → ${esc(J.name)}</h4><em>${esc(J.blurb)}</em></div>${state}${perks}<div class="job-perk all"><b>In all</b><p>About a third more damage (with the above, for an average player on a boss), and a mark of ${esc(J.name)} that others can see.</p></div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    if (st === 'ready') {
      btn.className = 'primary job-go';
      btn.textContent = `Advance: become ${J.name}`;
      btn.addEventListener('click', () => { talkNote = ''; applyNow({ type: 'claimQuest', id: qid }); });
    } else if (open && !st) {
      btn.className = 'primary';
      btn.textContent = 'Take the trial';
      btn.addEventListener('click', () => applyNow({ type: 'acceptQuest', id: qid }));
    } else btn.remove();
    if (btn.textContent) list.appendChild(btn);
    jobChangeCard(list); // (14 Dec) another path, for a Job Change Token
  }
  /** (14 Dec) At the instructor: change to another path of the class, for a Job Change Token (bought here for gold). */
  function jobChangeCard(list) {
    const p = world.player;
    if (!p.spec || world.trial) return;
    const have = (p.misc && p.misc.jobToken) || 0, cost = world.jobTokenCost();
    const card = document.createElement('div');
    card.className = 'job-card job-change';
    card.style.setProperty('--job', '#9aa8c4');
    card.innerHTML = `<div class="job-head"><small>Job change</small><h4>Another path</h4><em>Become one of your class's other two subclasses. Your 1st Job's skills stay; the rest are learnt again on the new path, and its Job Advancement comes with you. It takes a Job Change Token: you have <b>${have}</b>.</em></div>`;
    const buy = document.createElement('button');
    buy.type = 'button';
    buy.className = 'ghost';
    buy.textContent = `Buy a Job Change Token · ${cost.toLocaleString()} gold`;
    buy.disabled = (p.gold || 0) < cost;
    buy.addEventListener('click', () => { applyNow({ type: 'buyJobToken' }); renderTalk(); });
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'primary';
    go.textContent = 'Choose another path';
    go.disabled = have < 1;
    go.title = have < 1 ? 'Takes a Job Change Token' : '';
    go.addEventListener('click', () => openSpecPick());
    card.append(buy, go);
    list.appendChild(card);
  }

  /**
   * (0.75) Bram's anvil: the blacksmith's upgrades (+8% to every stat on a piece a time, up to +10), for
   * scrap and gold, on what you wear. It was only on the Ring's hub screen; now it is beside the caches.
   */
  /**
   * (15 Dec) The Registrar: a hero still called by its class uses its Name Change Token here to take a name of its own,
   * once. Online the server checks no other character has it (game-server/accounts.mjs nameFree) and answers renamed or
   * renameNo; on a copy of the game played alone it is taken at once.
   */
  let renameMsg = '';
  function renderRegistrar(list) {
    const p = world.player;
    const box = document.createElement('div');
    box.className = 'quest registrar';
    if (p.charName) {
      box.innerHTML = `<h4>In the rolls</h4><p>Your name: <b>${esc(p.charName)}</b>.</p>`;
      list.appendChild(box);
      return;
    }
    if (!(p.renameTok > 0)) { box.innerHTML = '<h4>In the rolls</h4><p>Nothing for you to sign today.</p>'; list.appendChild(box); return; }
    box.innerHTML = `<h4>Name Change Token</h4><p>This hero is still in the rolls as "${esc(CLASSES[world.cls].name)}". Your token lets you write a name of its own, <b>once</b>. No two characters may share a name.</p>
      <form class="reg-form"><input maxlength="12" autocomplete="off" spellcheck="false" placeholder="Name" aria-label="New name" /><button type="submit" class="primary">Use the token</button></form>
      <small class="reg-msg">${esc(renameMsg || '2 to 12 letters or numbers, _ between if you like (no spaces).')}</small>`;
    list.appendChild(box);
    const form = box.querySelector('form'), input = form.querySelector('input');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, ' ');
      const msg = box.querySelector('.reg-msg');
      if (!NAME_RX.test(name)) { msg.textContent = 'A name is 2 to 12 letters or numbers, _ between if you like (no spaces).'; msg.classList.add('bad'); return; }
      if (isClassName(name)) { msg.textContent = `"${name}" can't be used as a name. Choose another.`; msg.classList.add('bad'); return; }
      msg.textContent = 'Writing it in...'; msg.classList.remove('bad');
      if (net && net.room) net.room.send({ t: 'rename', name });
      else if (world.renameHero(name)) persist(); // (a copy played alone: no other characters to check against)
    });
  }

  function renderSmith(list, imprintsOnly = false) {
    const p = world.player;
    if (!imprintsOnly) {
    if (world.questState('anvil') === 'active') {
      // (1.28) The Anvil: how it works, once, while the quest is on
      const how = document.createElement('div');
      how.className = 'quest anvil-how';
      how.innerHTML = `<h4>How the anvil works</h4><ul>
        <li><b>Each pass</b> adds 8% to every stat on the piece, and to <b>+10</b> (+80%) it always lands.</li>
        <li><b>Every piece has a limit</b> by its level: +5 up to level 90 gear, +8 at 100, +10 at 120, +15 at 140, +20 past that. Gear dropped by ordinary monsters stops 3 sooner.</li>
        <li><b>Past +10 is tempering</b>, up to +20: a pass may fail, and a failed one now and then breaks the piece. What that means is written under the anvil, below.</li>
        <li>It costs <b>scrap and gold</b>, more for each pass and for rarer pieces. Scrap comes from scrapping gear you don't need (the Inventory's Scrap button).</li>
        <li>It <b>stays with the piece</b>. Upgrade what you'll keep wearing (an Immortal, an Eternal), not what you'll swap out next week.</li>
        <li><b>Shift+click</b> goes as far as your scrap and gold allow.</li>
      </ul><p class="odds">For The Anvil: upgrade any piece once, below.</p>`;
      list.appendChild(how);
    }
    const box = document.createElement('div');
    box.className = 'quest vault' + (world.questState('anvil') === 'active' ? ' anvil-learn' : '');
    box.innerHTML = `<h4>Bram's anvil<small>${(p.scrap || 0).toLocaleString()} scrap &middot; ${(p.gold || 0).toLocaleString()} gold</small></h4><p>"Leave it with me a minute. Every pass on the anvil and it's that bit better. Up to ten, it's sure as sunrise. Past ten the metal starts arguing back."</p><p class="setting-desc">Each upgrade adds 8% to every stat on the piece, and to +10 it always lands. Hold Shift and click to go as far as your scrap and gold allow, up to +10.</p>
      <details class="temper-how"><summary>Tempering: +11 to +${MAX_PLUS}</summary><ul>
        <li>Each pass adds <b>${Math.round(TEMPER.step[1] * 100)}%</b> to every stat from +11 to +15, and <b>${Math.round(TEMPER.step[2] * 100)}%</b> from +16 to +${MAX_PLUS} (a +${MAX_PLUS} piece has ${plusMult(MAX_PLUS).toFixed(1)} times its stats).</li>
        <li>A pass <b>may fail</b>: it lands ${Math.round(TEMPER.chance[0] * 100)}% of the time at +11, down to ${Math.round(TEMPER.chance[9] * 100)}% at +${MAX_PLUS}. The scrap and gold are spent either way. <b>Every failure adds ${Math.round(TEMPER.pity * 100)} points</b> to the next try at that level, until it lands.</li>
        <li>A failed pass usually leaves the piece as it was. Now and then it <b>breaks</b> it: ${(TEMPER.breaks[0] * 100).toFixed(0)}% of failures at +11, up to ${(TEMPER.breaks[9] * 100).toFixed(0)}% at +${MAX_PLUS}. Each row says its own chance.</li>
        <li>A broken piece is gone and leaves an <b>Imprint</b>: its lines exactly as good as they were, its Potential, its stars, and its + level at the last checkpoint (<b>+10</b>, or <b>+15</b> for a piece that had reached it). Press the Imprint onto another piece of the same slot and main stat, of the same rarity or better, and that piece takes all of it. The broken piece's own Immortal effect is lost.</li>
        <li>An <b>Anvil Ward</b> stops one break, and is used up only when it does. Wards come from Nightmare bosses, sealed Breaches and the Breach's exchange.</li>
        <li>An <b>Eternal never breaks</b>: it falls back to its checkpoint instead.</li>
      </ul></details>
      <label class="temper-ward"><input type="checkbox" id="temper-ward" ${useWard ? 'checked' : ''}> Let an Anvil Ward stop a break <span class="setting-desc">(you have ${(p.misc && p.misc.ward) || 0})</span></label>`;
    box.querySelector('#temper-ward').addEventListener('change', (e) => { useWard = e.target.checked; });
    for (const slot of SLOTS) {
      const item = p.equipped[slot];
      const row = document.createElement('div');
      row.className = 'vault-row';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost';
      if (!item) {
        row.innerHTML = `<div><b style="color:var(--muted)">No ${SLOT_NAMES[slot].toLowerCase()} worn</b></div>`;
        b.textContent = 'Upgrade';
        b.disabled = true;
      } else {
        const plus = item.plus || 0;
        const cost = upgradeCost(item);
        const temper = plus >= TEMPER.safe && plus < MAX_PLUS; // (1.90) past +10: a chance, and a risk
        const chance = temperChance(plus + 1, item.tf), brk = temperBreak(plus + 1), back = checkpointOf(plus);
        const risk = temper ? ` &middot; <b class="temper-odds">lands ${Math.round(chance * 100)}%</b>${item.tf ? ` <span class="temper-pity">(+${Math.round(Math.min(1, TEMPER.pity * item.tf) * 100)} from ${item.tf} failed)</span>` : ''} &middot; <span class="temper-risk">a failure ${item.eternal ? 'drops it to' : 'breaks it'} ${(brk * 100).toFixed(brk < 0.1 ? 1 : 0).replace(/\.0$/, '')}% of the time${item.eternal ? ` +${back}` : `, leaving an Imprint at +${back}`}</span>` : '';
        row.innerHTML = `<div><b style="color:${RARITIES[item.rarity].color}">${esc(itemName(item))}</b><div class="odds">${SLOT_NAMES[slot]}${plus >= MAX_PLUS ? ' &middot; fully tempered' : ` &middot; ${cost.scrap.toLocaleString()} scrap + ${cost.gold.toLocaleString()} gold${risk}`}</div></div>`;
        const cap = plusCap(item); // (2.4) how far this piece can go, by its level
        b.textContent = plus >= cap ? (cap < MAX_PLUS ? `At its limit (+${cap})` : 'Max') : temper ? `Temper to +${plus + 1}` : `Upgrade to +${plus + 1}`;
        b.disabled = plus >= cap || p.scrap < cost.scrap || p.gold < cost.gold;
        b.dataset.up = slot; // (2.4) for the guide
        { const capEl = document.createElement('span'); capEl.className = 'plus-cap'; capEl.dataset.cap = slot; capEl.textContent = `+${plus} / ${cap}`; capEl.title = `This piece can go to +${cap}${item.field ? ' (gear dropped by ordinary monsters stops a little sooner)' : ''}.`; row.appendChild(capEl); }
        if (temper) b.classList.add('temper');
        b.title = temper ? 'One pass. It may fail, and a failure may break the piece.' : 'Shift+click: as many upgrades as you can afford, up to +10';
        b.addEventListener('click', (ev) => {
          // Shift: work out how many it can afford from here, and send that many
          let n = 1;
          if (ev.shiftKey && !temper) {
            let scrap = p.scrap, gold = p.gold;
            n = 0;
            for (let k = plus; k < Math.min(TEMPER.safe, cap); k++) { // (1.90) never into tempering: each of those is its own choice; (2.4) nor past its cap
              const c = upgradeCost(Object.assign({}, item, { plus: k }));
              if (scrap < c.scrap || gold < c.gold) break;
              scrap -= c.scrap;
              gold -= c.gold;
              n++;
            }
          }
          for (let i = 0; i < Math.max(1, n); i++) applyNow({ type: 'upgrade', slot, ward: useWard });
          renderTalk();
        });
      }
      row.appendChild(b);
      box.appendChild(row);
    }
    list.appendChild(box);
    } // (2.5.2) the rows above are the anvil window's own now
    // (1.90) Imprints: what broken pieces left, waiting to be pressed onto another piece
    if (p.imprints && p.imprints.length) {
      const ib = document.createElement('div');
      ib.className = 'quest vault imprints';
      ib.innerHTML = `<h4>Imprints<small>${p.imprints.length} waiting</small></h4><p class="setting-desc">What a broken piece left behind. Press one onto the piece you are wearing in that slot (the same main stat, the same rarity or better): it takes the Imprint's lines, Potential, + level and stars in place of its own, and keeps its own rarity, level, set and effect.</p>`;
      p.imprints.forEach((imp, i) => {
        const row = document.createElement('div');
        row.className = 'vault-row';
        const worn = p.equipped[imp.slot], why = imprintWhyNot(imp, worn);
        const lines = imp.lines.map(([k, q]) => `<span style="color:${RARITIES[lineTier({ stats: { [k]: 1 }, q: { [k]: q }, qv: { [k]: 1 } }, k)].color}">${STATS[k] ? STATS[k].label : k}</span>`).join(', ');
        row.innerHTML = `<div><b style="color:${RARITIES[imp.rarity].color}">Imprint of ${esc(imp.from)}${imp.plus ? ` +${imp.plus}` : ''}${imp.stars ? ' ' + '★'.repeat(imp.stars) : ''}</b><div class="odds">${SLOT_NAMES[imp.slot]} &middot; ${RARITIES[imp.rarity].name} or better &middot; ${lines}${imp.pot ? ' &middot; its Potential' : ''}${why ? `<br><span class="temper-risk">${esc(why)}</span>` : worn ? `<br>Onto ${esc(itemName(worn))}: its own lines${worn.plus ? `, +${worn.plus}` : ''}${worn.stars ? ', stars' : ''}${worn.pot ? ', Potential' : ''} are replaced.` : ''}</div></div>`;
        const press = document.createElement('button');
        press.type = 'button';
        press.className = 'primary tiny';
        press.textContent = 'Press it on';
        press.disabled = !!why;
        press.addEventListener('click', () => confirmModal({
          title: `Press the Imprint of ${esc(imp.from)} onto ${esc(itemName(worn))}?`,
          html: `<p>${esc(itemName(worn))} takes the Imprint's lines, Potential, +${imp.plus} and ${imp.stars} star${imp.stars === 1 ? '' : 's'} in place of its own. This cannot be undone.</p>`,
          ok: 'Press it on',
          onOk: () => { applyNow({ type: 'imprint', index: i, slot: imp.slot }); renderTalk(); },
        }));
        const scrap = document.createElement('button');
        scrap.type = 'button';
        scrap.className = 'ghost tiny';
        scrap.textContent = `Scrap for ${imprintSand(imp)} Sand`;
        scrap.addEventListener('click', () => confirmModal({
          title: `Scrap the Imprint of ${esc(imp.from)}?`,
          html: `<p>It is gone for good, for ${imprintSand(imp)} Recasting Sand.</p>`,
          ok: 'Scrap it',
          onOk: () => { applyNow({ type: 'imprintScrap', index: i }); renderTalk(); },
        }));
        const btns = document.createElement('div');
        btns.className = 'imprint-btns';
        btns.append(press, scrap);
        row.appendChild(btns);
        ib.appendChild(row);
      });
      list.appendChild(ib);
    }
  }
  let useWard = true; // (1.90) the Anvil: let a Ward stop a break

  /**
   * (2.5.2) The anvil's own window (Ko Ko: "move blacksmithing into an UI like maplestory starforcing"): the pieces you
   * wear down the side; the one chosen, big, with its + as a row of marks to its limit, what the next pass does to every
   * stat, the odds (success, fail, break), the cost and what you have; one button. Under it, Imprints and the caches.
   */
  let anvilSel = 'weapon', anvilNote = null;
  function anvilSaid(kind, text) { anvilNote = { kind, text }; if (mode === 'anvil') renderAnvil(); }
  function renderAnvil() {
    const p = world.player, root = $('anvil-body');
    if (!world.anvilOpen()) { root.innerHTML = `<p class="setting-desc">"Not yet, lad. Bring me a few more levels and we'll talk about the anvil." (Bram, level 10)</p>`; return; }
    if (!p.equipped[anvilSel]) anvilSel = SLOTS.find((s) => p.equipped[s]) || 'weapon';
    const list = SLOTS.map((slot) => {
      const it = p.equipped[slot];
      return `<button type="button" class="av-pick${slot === anvilSel ? ' on' : ''}" data-sel="${slot}" ${it ? '' : 'disabled'}><span>${SLOT_NAMES[slot]}</span><b style="color:${it ? RARITIES[it.rarity].color : 'var(--muted)'}">${it ? esc(itemName(it)) : 'nothing worn'}</b><em>${it ? `+${it.plus || 0}` : ''}</em></button>`;
    }).join('');
    const item = p.equipped[anvilSel];
    let card = '<p class="setting-desc">Wear something to put it on the anvil.</p>';
    if (item) {
      const plus = item.plus || 0, cap = plusCap(item), done = plus >= cap, cost = upgradeCost(item);
      const temper = plus >= TEMPER.safe && plus < MAX_PLUS;
      const chance = temper ? temperChance(plus + 1, item.tf) : 1, brk = temper ? temperBreak(plus + 1) : 0;
      const pips = Array.from({ length: MAX_PLUS }, (_, i) => `<i class="${i < plus ? 'on' : ''}${i >= cap ? ' shut' : ''}${i === TEMPER.safe - 1 ? ' gap' : ''}"></i>`).join('');
      const now = plusMult(plus), next = plusMult(Math.min(MAX_PLUS, plus + 1));
      const odds = done ? `<p class="av-odds">${cap < MAX_PLUS ? `At this piece's limit (+${cap}). Higher-level gear goes further.` : 'Fully tempered.'}</p>`
        : temper ? `<p class="av-odds"><b class="ok">Success ${Math.round(chance * 100)}%</b> · <b class="no">Fail ${Math.round((1 - chance) * (1 - brk) * 100)}%</b> (it stays +${plus}) · <b class="bad">Break ${((1 - chance) * brk * 100).toFixed(1)}%</b> (an Imprint at +${checkpointOf(plus)})${item.tf ? ` <span class="setting-desc">· +${Math.round(Math.min(1, TEMPER.pity * item.tf) * 100)}% from ${item.tf} fail${item.tf === 1 ? '' : 's'} in a row</span>` : ''}</p>`
        : `<p class="av-odds"><b class="ok">Success 100%</b> · up to +${TEMPER.safe} a pass always lands</p>`;
      const can = !done && p.scrap >= cost.scrap && p.gold >= cost.gold;
      card = `<div class="av-item"><b style="color:${RARITIES[item.rarity].color}">${esc(itemName(item))}</b><span>${SLOT_NAMES[anvilSel]} · level ${item.ilvl || item.level || 1}</span></div>
        <div class="av-pips" title="+${plus} of a limit of +${cap}">${pips}</div>
        <div class="av-step"><b>+${plus}</b>${done ? '' : `<span>→</span><b class="nx">+${plus + 1}</b>`}<em data-cap="${anvilSel}">+${plus} / ${cap}</em></div>
        <p class="av-stat">Every stat on the piece: <b>${Math.round((now - 1) * 100)}%</b> more${done ? '' : ` → <b class="nx">${Math.round((next - 1) * 100)}%</b> more`}</p>
        ${odds}
        ${done ? '' : `<p class="av-cost">Costs <b>${cost.scrap.toLocaleString()}</b> scrap <span class="setting-desc">(you have ${(p.scrap || 0).toLocaleString()})</span> and <b>${cost.gold.toLocaleString()}</b> gold <span class="setting-desc">(you have ${(p.gold || 0).toLocaleString()})</span></p>`}
        ${temper && !done ? `<label class="temper-ward"><input type="checkbox" id="av-ward" ${useWard ? 'checked' : ''}> Let an Anvil Ward stop a break <span class="setting-desc">(you have ${(p.misc && p.misc.ward) || 0})</span></label>` : ''}
        <div class="av-btns">${done ? '' : `<button type="button" class="primary av-go${temper ? ' temper' : ''}" data-up="${anvilSel}" ${can ? '' : 'disabled'}>${temper ? `Temper to +${plus + 1}` : `Upgrade to +${plus + 1}`}</button>`}${!done && !temper && plus + 1 < Math.min(TEMPER.safe, cap) ? `<button type="button" class="ghost" data-up-all="${anvilSel}" ${can ? '' : 'disabled'}>As far as I can, to +${Math.min(TEMPER.safe, cap)}</button>` : ''}</div>
        ${anvilNote ? `<p class="av-note ${anvilNote.kind}">${anvilNote.text}</p>` : ''}`;
    }
    root.innerHTML = `<div class="av-wrap"><div class="av-list">${list}</div><div class="av-card quest vault">${card}</div></div><div class="av-more"></div>`;
    for (const b of root.querySelectorAll('[data-sel]')) b.addEventListener('click', () => { anvilSel = b.dataset.sel; anvilNote = null; renderAnvil(); });
    const ward = root.querySelector('#av-ward');
    if (ward) ward.addEventListener('change', (e) => { useWard = e.target.checked; });
    const go = root.querySelector('[data-up]');
    if (go) go.addEventListener('click', () => { anvilNote = null; applyNow({ type: 'upgrade', slot: go.dataset.up, ward: useWard }); renderAnvil(); });
    const all = root.querySelector('[data-up-all]');
    if (all) all.addEventListener('click', () => {
      const it = p.equipped[anvilSel], cap = plusCap(it);
      let scrap = p.scrap, gold = p.gold, n = 0;
      for (let k = it.plus || 0; k < Math.min(TEMPER.safe, cap); k++) { const c = upgradeCost(Object.assign({}, it, { plus: k })); if (scrap < c.scrap || gold < c.gold) break; scrap -= c.scrap; gold -= c.gold; n++; }
      anvilNote = null;
      for (let i = 0; i < n; i++) applyNow({ type: 'upgrade', slot: anvilSel, ward: useWard });
      renderAnvil();
    });
    const more = root.querySelector('.av-more');
    renderSmith(more, true); // Imprints
    renderVault(more); // (0.62) the Warden's caches, opened at the forge
  }

  /**
   * (2.6.1) Expeditions (net/expedition.js): the account's heroes out on their own, filling a chest with Seals by the
   * clock. Online the server keeps the camp and answers; offline this browser keeps it (its heroes' levels from its
   * saves) and hands what is bought to the hero here, with the same rules.
   */
  const XP = { view: null, at: 0, note: '', locked: '' };
  const EXPED_KEY = 'afterwish-expedition-v1';
  const expedOnline = () => !!(net && net.server && net.room && !net.alone);
  function expedLocalLevels() { if (realmOn) return [world.player.level]; /* (2.12.0) the realm hero alone */ const out = {}; for (const k of listSaveKeys()) { const sv = loadSave(k); if (sv && sv.level) out[k] = sv.level; } out._me = world.player.level; return Object.values(out); }
  function expedLocal(op, id) {
    const EK = realmOn ? EXPED_KEY + '-realm' : EXPED_KEY; // (2.12.0) the Test Realm's camp is its own
    let S; try { S = JSON.parse(localStorage.getItem(EK) || 'null'); } catch { S = null; }
    const now = Date.now(), levels = expedLocalLevels();
    if (Math.max(...levels) < EXPEDITION.from) return { ok: false, locked: true, reason: `Expeditions open when a hero reaches level ${EXPEDITION.from}.` };
    if (!S) S = expedFresh(now);
    let r = { ok: true };
    if (op === 'collect') { r.got = expedCollect(S, now, levels); world.questEvent('expedition', {}); } // (2.6.2) Out on Expedition
    else if (op === 'upgrade') { const u = expedUpgrade(S); if (u.no) r = { ok: false, reason: u.no }; }
    else if (op === 'buy') { const it = expedBuy(S, id, now); if (it.no) r = { ok: false, reason: it.no }; else { expedGive(world, it.give); r.bought = it.id; persist(); } }
    try { localStorage.setItem(EK, JSON.stringify(S)); } catch {}
    r.view = expedView(S, now, levels);
    return r;
  }
  function expedSend(op, extra = {}) { if (expedOnline()) net.room.send({ t: 'expedition', op, ...extra }); else expedAnswer({ op, ...expedLocal(op, extra.id) }); }
  function expedOpen() { XP.note = ''; expedSend('view'); renderExped(); }
  function expedAnswer(msg) {
    if (msg.view) { XP.view = msg.view; XP.at = Date.now(); }
    XP.locked = msg.locked ? msg.reason : '';
    if (!msg.ok && !msg.locked) XP.note = msg.reason || 'That did not work.';
    else if (msg.op === 'collect') { XP.note = msg.got ? `Collected ${msg.got} Seals.` : 'The chest is empty: come back later.'; if (msg.got) sfx.pickup(3); }
    else if (msg.op === 'upgrade') { XP.note = `The camp grows: level ${msg.lvl}.`; sfx.levelUp(); }
    else if (msg.op === 'buy') { const it = EXP_SHOP.find((x) => x.id === msg.bought); XP.note = it ? `Bought: ${it.name}.` : 'Bought.'; sfx.ui(); }
    if (mode === 'expedition') renderExped();
  }
  let expedTick = null;
  function renderExped() {
    const root = $('exped-body');
    if (XP.locked) { root.innerHTML = `<p class="setting-desc">${esc(XP.locked)} Your heroes then go out on their own: the stronger your account's heroes, the faster Seals pile up, even while you are away. Spend them on EXP, Immortal Fragments, cubes and anvil supplies.</p>`; return; }
    const V = XP.view;
    if (!V) { root.innerHTML = '<p class="setting-desc">Asking the camp...</p>'; return; }
    const live = Math.min(V.cap, Math.floor(V.stored + V.rate * (Date.now() - XP.at) / 3600e3));
    const full = live >= V.cap, pct = V.cap ? Math.min(1, live / V.cap) : 0;
    const toStage = V.stage < EXPEDITION.stageMax ? EXPEDITION.stageEvery - (V.earned % EXPEDITION.stageEvery) : 0;
    const shop = EXP_SHOP.map((it) => { const left = it.per - (V.bought[it.id] || 0); return `<div class="xp-item"><b>${esc(it.name)}</b><span>${esc(it.text)}</span><em>${it.cost} Seals · ${left} of ${it.per} left this week</em><button type="button" class="primary" data-xp-buy="${it.id}" ${left > 0 && V.coins >= it.cost ? '' : 'disabled'}>Buy</button></div>`; }).join('');
    root.innerHTML = `<div class="xp-top">
        <div class="xp-scene${full ? ' full' : ''}" aria-hidden="true"><i></i><i></i><i></i><u></u></div>
        <div class="xp-stats"><h3>Stage ${V.stage + 1}</h3><p>${V.heroes} hero${V.heroes === 1 ? '' : 'es'} out (strength ${V.points}) · <b>${V.rate}</b> Seals an hour${V.stage ? ` (+${Math.round(V.stage * EXPEDITION.stagePct * 100)}% from stages)` : ''}</p><p class="setting-desc">${toStage ? `${toStage} more Seals earned and they push on to stage ${V.stage + 2} (1% faster).` : 'As far as they can go.'} Every hero of level ${EXPEDITION.heroFrom} or more on your account adds to the strength, the higher the more.</p></div></div>
      <div class="xp-chest"><div class="xp-bar"><i style="width:${(pct * 100).toFixed(1)}%"></i></div><p><b>${live}</b> of ${V.cap} Seals in the chest${full ? ' · <b class="xp-full">full: collect them, or the expedition stops earning</b>' : ` · full in ${((V.cap - live) / Math.max(0.01, V.rate)).toFixed(1)} h`}</p><button type="button" class="primary xp-collect" data-xp-collect>Collect</button></div>
      <div class="xp-camp"><p>Camp level <b>${V.lvl}</b> · the chest holds ${V.capHours} hours · <b>${V.coins}</b> Seals to spend</p>${V.next != null ? `<button type="button" class="ghost" data-xp-up ${V.coins >= V.next ? '' : 'disabled'}>Grow the camp (${V.next} Seals): ${Math.round(EXPEDITION.ratePerLvl * 100)}% faster, an hour more in the chest</button>` : '<p class="setting-desc">The camp is as big as it gets.</p>'}</div>
      ${XP.note ? `<p class="au-note">${esc(XP.note)}</p>` : ''}
      <h3 class="gd-h">The camp's stores</h3><div class="xp-shop">${shop}</div>`;
    const col = root.querySelector('[data-xp-collect]'); if (col) col.addEventListener('click', () => expedSend('collect'));
    const up = root.querySelector('[data-xp-up]'); if (up) up.addEventListener('click', () => expedSend('upgrade'));
    for (const b of root.querySelectorAll('[data-xp-buy]')) b.addEventListener('click', () => expedSend('buy', { id: b.dataset.xpBuy }));
    if (!expedTick) expedTick = setInterval(() => { if (mode !== 'expedition') { clearInterval(expedTick); expedTick = null; return; } const n = $('exped-body').querySelector('.xp-chest p b'); if (n && XP.view) { const V2 = XP.view; const l2 = Math.min(V2.cap, Math.floor(V2.stored + V2.rate * (Date.now() - XP.at) / 3600e3)); if (String(l2) !== n.textContent) renderExped(); } }, 1000);
  }

  /**
   * (2.5.3) The Auction House (the HUD's Auction button, in any town), MapleStory's: Browse what others have up and buy it outright; Sell a
   * piece from your bag (any but an Eternal, upgraded or not) or some cubes, at your price, for 12, 24 or 48 hours; My
   * listings, to take one back; and the box, where your gold from sales and anything that came back waits. The server
   * keeps it all (net/auction.js, net/shards.js auctionOp); this window only asks and shows.
   */
  const AU = { tab: 'browse', list: [], mine: [], box: null, f: { kind: '', slot: '', mine: true, q: '', sort: 'price' }, sel: null, price: '', hours: 24, n: 1, note: '', busy: false };
  const auSig = (it) => (it ? `${it.id || ''}|${it.name || ''}|${it.ilvl || it.level || 1}|${it.rarity || 0}|${it.plus || 0}|${it.slot || ''}` : ''); // (as net/shards.js itemSig)
  const auOnline = () => !!(net && net.server && net.room && !net.alone);
  function auSend(op, extra = {}) { if (!auOnline()) return; AU.busy = true; net.room.send({ t: 'auction', op, ...extra }); }
  function auBrowse() { auSend('browse', { f: { kind: AU.f.kind, slot: AU.f.slot, cls: AU.f.mine ? world.cls : '', q: AU.f.q, sort: AU.f.sort } }); }
  function auctionOpen() { AU.note = ''; if (auOnline()) { auBrowse(); auSend('mine'); } renderAuction(); }
  function auctionAnswer(msg) {
    AU.busy = false;
    if (msg.op === 'sold') { hud.banner('Sold at auction', msg.text); sfx.levelUp(); if (mode === 'auction') auSend('mine'); return; }
    if (!msg.ok) { if (msg.op === 'browse' || msg.op === 'mine') return; AU.note = msg.reason || 'That did not work.'; } // (a read turned away for coming too soon: the next one answers)
    else {
      if (msg.list) AU.list = msg.list;
      if (msg.mine) AU.mine = msg.mine;
      if (msg.box) AU.box = msg.box;
      if (msg.op === 'sell') { AU.note = 'Listed.'; AU.sel = null; AU.price = ''; sfx.ui(); auBrowse(); }
      if (msg.op === 'buy') { AU.note = msg.toBox ? 'Bought. Your bag was full: it waits in your box.' : 'Bought: it is in your bag.'; sfx.pickup(3); auBrowse(); auSend('mine'); }
      if (msg.op === 'cancel') AU.note = 'Taken back: it waits in your box.';
      if (msg.op === 'collect') { const g = msg.got || {}; AU.note = `Collected ${(g.gold || 0).toLocaleString()} gold${g.items ? `, ${g.items} piece${g.items === 1 ? '' : 's'}` : ''}${Object.keys(g.cubes || {}).length ? ', and cubes' : ''}.`; sfx.ui(); }
    }
    if (mode === 'auction') renderAuction();
  }
  const auLeft = (until) => { const m = Math.max(0, Math.round((until - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
  // (2.6.2) Immortal Fragments are sold as cubes are
  const AU_MAT = { fragment: { name: 'Immortal Fragment', color: '#ff9a4a' } };
  const auThing = (k) => CUBES[k] || AU_MAT[k] || { name: k, color: '#ccc' };
  const auName = (L) => L.kind === 'cube' ? `${L.cube.n} × ${auThing(L.cube.key).name}` : `${itemName(L.item)}`;
  const auColor = (L) => L.kind === 'cube' ? auThing(L.cube.key).color : (RARITIES[L.item.rarity] || RARITIES[0]).color;
  function renderAuction() {
    const root = $('auction-body'), p = world.player;
    if (!auOnline()) { root.innerHTML = '<p class="setting-desc">The Auction House is for the server world: join a channel to buy and sell with other players.</p>'; return; }
    const B = AU.box, boxN = B ? (B.gold > 0 ? 1 : 0) + B.items.length + Object.keys(B.cubes || {}).length : 0;
    const tabs = [['browse', 'Browse'], ['sell', 'Sell'], ['mine', `My listings${AU.mine.length ? ` (${AU.mine.length})` : ''}`], ['box', `Collect${boxN ? ` (${boxN})` : ''}`]].map(([id, n]) => `<button type="button" class="${AU.tab === id ? 'on' : ''}" data-au-tab="${id}">${n}</button>`).join('');
    let body = '';
    if (AU.tab === 'browse') {
      const opt = (v, n, cur) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${n}</option>`;
      body = `<div class="au-filters">
        <select data-au-f="kind">${opt('', 'Everything', AU.f.kind)}${opt('gear', 'Gear', AU.f.kind)}${opt('cube', 'Cubes and fragments', AU.f.kind)}</select>
        <select data-au-f="slot">${opt('', 'Any slot', AU.f.slot)}${SLOTS.map((s) => opt(s, SLOT_NAMES[s], AU.f.slot)).join('')}</select>
        <label><input type="checkbox" data-au-f="mine" ${AU.f.mine ? 'checked' : ''}> For my class</label>
        <input type="search" data-au-f="q" placeholder="Search names" value="${esc(AU.f.q)}" maxlength="40">
        <select data-au-f="sort">${opt('price', 'Cheapest first', AU.f.sort)}${opt('new', 'Newest first', AU.f.sort)}${opt('level', 'Highest level', AU.f.sort)}</select>
        <button type="button" class="ghost" data-au-refresh>Search</button></div>
        <div class="au-list">${AU.list.length ? AU.list.map((L) => `<div class="au-row"><div><b style="color:${auColor(L)}">${esc(auName(L))}</b><span>${L.kind === 'gear' ? `${SLOT_NAMES[L.slot] || ''} · level ${L.level}${L.cls ? ` · ${CLASSES[L.cls] ? CLASSES[L.cls].name : L.cls}` : ''} · ` : ''}from ${esc(L.seller.name)} · ${auLeft(L.until)} left</span></div><em>${L.price.toLocaleString()} gold</em><button type="button" class="primary" data-au-buy="${L.id}" ${L.price > (p.gold || 0) ? 'disabled title="Not enough gold"' : ''}>Buy</button></div>`).join('') : '<p class="setting-desc">Nothing up that matches. Try fewer filters.</p>'}</div>`;
    } else if (AU.tab === 'sell') {
      const gear = p.bag.map((it, i) => ({ it, i })).filter(({ it }) => it && !it.eternal);
      const cubes = [...Object.entries(p.cubes || {}), ['wishglass', p.wishglass || 0], ['fragment', (p.misc && p.misc.fragment) || 0]].filter(([, n]) => n > 0);
      const pick = gear.map(({ it, i }) => `<button type="button" class="av-pick${AU.sel === `b${i}` ? ' on' : ''}" data-au-sel="b${i}"><span>${SLOT_NAMES[it.slot] || ''} · level ${it.ilvl || it.level || 1}</span><b style="color:${(RARITIES[it.rarity] || RARITIES[0]).color}">${esc(itemName(it))}</b></button>`).join('')
        + cubes.map(([k, n]) => `<button type="button" class="av-pick${AU.sel === `c${k}` ? ' on' : ''}" data-au-sel="c${k}"><span>${k === 'fragment' ? 'Material' : 'Cube'} · you have ${n}</span><b style="color:${auThing(k).color}">${auThing(k).name}</b></button>`).join('');
      let form = '<p class="setting-desc">Choose a piece from your bag (anything but an Eternal, upgraded or not; take off what you wear first) or some cubes or Immortal Fragments.</p>';
      if (AU.sel) {
        const cube = AU.sel[0] === 'c', key = AU.sel.slice(1), it = cube ? null : p.bag[Number(key)];
        const have = cube ? (key === 'wishglass' ? p.wishglass || 0 : key === 'fragment' ? (p.misc && p.misc.fragment) || 0 : (p.cubes || {})[key] || 0) : 1;
        const price = Math.floor(Number(AU.price) || 0), cut = Math.floor(price * CONFIG.AUCTION.cut);
        form = `<div class="au-sell"><b style="color:${cube ? auThing(key).color : (RARITIES[it.rarity] || RARITIES[0]).color}">${esc(cube ? auThing(key).name : itemName(it))}</b>
          ${cube ? `<label>How many <input type="number" data-au-n min="1" max="${have}" value="${Math.min(AU.n, have)}"> of ${have}</label>` : ''}
          <label>Price <input type="number" data-au-price min="${CONFIG.AUCTION.minPrice}" max="${CONFIG.AUCTION.maxPrice}" value="${esc(AU.price)}" placeholder="gold"> gold${cube ? ' for them all' : ''}</label>
          <label>Up for <select data-au-hours>${CONFIG.AUCTION.hours.map((h) => `<option value="${h}" ${AU.hours === h ? 'selected' : ''}>${h} hours</option>`).join('')}</select></label>
          <p class="setting-desc">${price ? `If it sells you get <b>${(price - cut).toLocaleString()}</b> gold (the house keeps ${Math.round(CONFIG.AUCTION.cut * 100)}%: ${cut.toLocaleString()}).` : `The house keeps ${Math.round(CONFIG.AUCTION.cut * 100)}% of a sale.`} It leaves you now; if it doesn't sell in time it comes back to your box. Up to ${CONFIG.AUCTION.perAccount} listings at once.</p>
          <button type="button" class="primary" data-au-list ${price >= CONFIG.AUCTION.minPrice ? '' : 'disabled'}>List it</button></div>`;
      }
      body = `<div class="av-wrap"><div class="av-list au-picks">${pick || '<p class="setting-desc">Nothing in your bag or cubes to sell.</p>'}</div><div class="quest vault">${form}</div></div>`;
    } else if (AU.tab === 'mine') {
      body = `<div class="au-list">${AU.mine.length ? AU.mine.map((L) => `<div class="au-row"><div><b style="color:${auColor(L)}">${esc(auName(L))}</b><span>${L.until > Date.now() ? `${auLeft(L.until)} left` : 'time is up: on its way to your box'}</span></div><em>${L.price.toLocaleString()} gold</em><button type="button" class="ghost" data-au-cancel="${L.id}">Take back</button></div>`).join('') : '<p class="setting-desc">You have nothing up. Sell something under Sell.</p>'}</div>`;
    } else {
      const b = B || { gold: 0, items: [], cubes: {}, notes: [] };
      const has = b.gold > 0 || b.items.length || Object.keys(b.cubes).length;
      body = `<div class="quest vault"><h4>Your box<small>for every hero on this account</small></h4>
        <p>${b.gold ? `<b>${b.gold.toLocaleString()}</b> gold from sales` : 'No gold waiting.'}</p>
        ${b.items.length ? `<p>${b.items.map((it) => `<span style="color:${(RARITIES[it.rarity] || RARITIES[0]).color}">${esc(it.name)}${it.plus ? ` +${it.plus}` : ''}</span>`).join(', ')}</p>` : ''}
        ${Object.keys(b.cubes).length ? `<p>${Object.entries(b.cubes).map(([k, n]) => `${n} × ${auThing(k).name}`).join(', ')}</p>` : ''}
        <button type="button" class="primary" data-au-collect ${has ? '' : 'disabled'}>Collect</button>
        ${b.notes.length ? `<ul class="au-notes">${b.notes.slice().reverse().map((n) => `<li>${esc(n.text)}</li>`).join('')}</ul>` : ''}</div>`;
    }
    root.innerHTML = `<div class="au-tabs">${tabs}<span class="au-gold">${(p.gold || 0).toLocaleString()} gold</span></div>${AU.note ? `<p class="au-note">${esc(AU.note)}</p>` : ''}${body}`;
    for (const b of root.querySelectorAll('[data-au-tab]')) b.addEventListener('click', () => { AU.tab = b.dataset.auTab; AU.note = ''; if (AU.tab === 'browse') auBrowse(); else if (AU.tab !== 'sell') auSend('mine'); renderAuction(); });
    for (const el of root.querySelectorAll('[data-au-f]')) el.addEventListener(el.type === 'search' ? 'change' : 'change', () => { const k = el.dataset.auF; AU.f[k] = el.type === 'checkbox' ? el.checked : el.value; auBrowse(); });
    const rf = root.querySelector('[data-au-refresh]'); if (rf) rf.addEventListener('click', () => { const q = root.querySelector('[data-au-f="q"]'); if (q) AU.f.q = q.value; auBrowse(); });
    for (const b of root.querySelectorAll('[data-au-buy]')) b.addEventListener('click', () => {
      const L = AU.list.find((x) => x.id === b.dataset.auBuy); if (!L) return;
      confirmModal({ title: `Buy ${esc(auName(L))}?`, html: `<p>For <b>${L.price.toLocaleString()}</b> gold, from ${esc(L.seller.name)}. You have ${(p.gold || 0).toLocaleString()}.</p>`, ok: 'Buy', onOk: () => auSend('buy', { id: L.id }) });
    });
    for (const b of root.querySelectorAll('[data-au-sel]')) b.addEventListener('click', () => { AU.sel = b.dataset.auSel; AU.n = 1; AU.note = ''; renderAuction(); });
    const pr = root.querySelector('[data-au-price]'); if (pr) pr.addEventListener('input', () => { AU.price = pr.value; const go = root.querySelector('[data-au-list]'); if (go) go.disabled = !(Math.floor(Number(pr.value) || 0) >= CONFIG.AUCTION.minPrice); });
    if (pr) pr.addEventListener('change', () => renderAuction());
    const hs = root.querySelector('[data-au-hours]'); if (hs) hs.addEventListener('change', () => { AU.hours = Number(hs.value); });
    const nn = root.querySelector('[data-au-n]'); if (nn) nn.addEventListener('change', () => { AU.n = Math.max(1, Math.floor(Number(nn.value) || 1)); });
    const ls = root.querySelector('[data-au-list]'); if (ls) ls.addEventListener('click', () => {
      const price = Math.floor(Number(AU.price) || 0);
      if (AU.sel[0] === 'b') { const i = Number(AU.sel.slice(1)); auSend('sell', { from: 'bag', idx: i, sig: auSig(p.bag[i]), price, hours: AU.hours }); }
      else auSend('sell', { from: 'cube', key: AU.sel.slice(1), n: AU.n, price, hours: AU.hours });
    });
    for (const b of root.querySelectorAll('[data-au-cancel]')) b.addEventListener('click', () => auSend('cancel', { id: b.dataset.auCancel }));
    const col = root.querySelector('[data-au-collect]'); if (col) col.addEventListener('click', () => auSend('collect'));
  }

  /** (2.5.2) Aldo's shelves: a Mastery Book for each of this hero's 3rd and 4th Job skills, bought and read at once. */
  function renderBooks(list) {
    const p = world.player, tree = world.tree ? world.tree() : null;
    const box = document.createElement('div');
    box.className = 'quest vault books';
    const B = CONFIG.MASTERY_BOOK;
    const rows = (tree || []).filter((t) => t.book).map((t) => {
      const have = !!(p.books && p.books[t.id]), lv = TAB_LEVEL_UI[t.tab] || 0, price = B.price[t.tab] || 0;
      const why = have ? 'Read' : p.level < lv ? `From level ${lv}` : p.gold < price ? 'Not enough gold' : '';
      const nm = t.name || (world.kit[t.slot] && world.kit[t.slot].name) || t.slot.toUpperCase();
      return `<div class="vault-row"><div><b>Mastery Book: ${esc(nm)}</b><div class="odds">${t.tab === 'j3' ? '3rd' : '4th'} Job · its top ${t.max} → <b>${t.max + B.levels}</b>, and ${B.levels} points to spend on it · each level past ${t.max}: ${Math.round(B.step * 100 * 10) / 10}% more from it · ${price.toLocaleString()} gold</div></div><button type="button" class="${have ? 'ghost' : 'primary'}" data-book="${esc(t.id)}" ${why ? 'disabled' : ''}>${why || 'Buy and read'}</button></div>`;
    }).join('');
    box.innerHTML = `<h4>Mastery Books<small>${(p.gold || 0).toLocaleString()} gold</small></h4><p class="setting-desc">A book raises one skill's top by ${B.levels} levels and brings the points for them (the Skills window, L). Read once, yours for good on this hero and subclass.</p>${rows || '<p class="setting-desc">Choose a subclass first: the books are for its 3rd and 4th Job skills.</p>'}`;
    for (const b of box.querySelectorAll('[data-book]')) b.addEventListener('click', () => { applyNow({ type: 'buyBook', id: b.dataset.book }); renderTalk(); });
    list.appendChild(box);
  }

  /**
   * (0.62) Bram's vault: Warden keys (and gold) open caches right here in Haven, so they are worth having
   * on the server world too. The same caches, odds and prices as the cache vault on the Ring's hub.
   */
  function renderVault(list) {
    const p = world.player;
    const box = document.createElement('div');
    box.className = 'quest vault';
    const bagFull = p.bag.length >= world.bagSize();
    const young = p.level < CACHE_EARLY.below; // (1.28)
    const youngNote = young ? `<p class="odds cache-early">Young hands pay ${Math.round((1 - CACHE_EARLY.discount) * 100)}% less until level ${CACHE_EARLY.below}, and Bram cracks an Iron Cache on the house every ${CACHE_EARLY.every} levels. More than half of what comes out is for the slot you're weakest in.</p>` : '';
    box.innerHTML = `<h4>The Warden's caches<small>${p.keys || 0} Warden key${p.keys === 1 ? '' : 's'}</small></h4><p>"Bring me what you take off the wardens up there and I'll crack it open. Gold works on the plainer ones."</p>${youngNote}<p class="setting-desc">Hold Shift and click to open 10 at once.</p>`;
    for (const tier in CACHES) {
      const def = CACHES[tier];
      const cost = world.cacheCost(tier);
      const total = def.odds.reduce((a, b) => a + b, 0);
      const odds = def.odds.map((o, i) => (o > 0 ? `<span style="color:${RARITIES[i].color}">${RARITIES[i].name} ${+((o / total) * 100).toFixed(1)}%</span>` : '')).filter(Boolean).join(' · ');
      const row = document.createElement('div');
      row.className = 'vault-row';
      const free = tier === 'iron' && (p.cacheTokens || 0) > 0; // (1.28) on the house
      const price = free ? `free (${p.cacheTokens})` : [cost.keys ? `${cost.keys} Warden key${cost.keys > 1 ? 's' : ''}` : '', cost.gold ? `${cost.gold.toLocaleString()} gold` : ''].filter(Boolean).join(' + ');
      // (1.28) pity: how soon the floor is sure
      const left = def.pity ? def.pity - ((p.cachePity && p.cachePity[tier]) || 0) : 0;
      const sure = def.pity ? `<div class="odds pity">${left <= 1 ? `The next one is sure to be <span style="color:${RARITIES[def.floor].color}">${RARITIES[def.floor].name}</span> or better` : `<span style="color:${RARITIES[def.floor].color}">${RARITIES[def.floor].name}</span> or better within ${left}`}</div>` : '';
      row.innerHTML = `<div><b>${esc(def.name)}</b><div class="odds">${odds}</div>${sure}</div>`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = tier === 'warden' || free ? 'primary' : 'ghost';
      b.textContent = `Open · ${price}`;
      b.disabled = bagFull || (!free && (p.gold < cost.gold || (p.keys || 0) < cost.keys));
      b.title = bagFull ? 'Your bag is full' : 'Shift+click opens 10 at once (as many as your keys, gold and bag room allow)';
      b.addEventListener('click', (ev) => applyNow({ type: 'openCache', tier, n: ev.shiftKey ? 10 : 1 }));
      row.appendChild(b);
      box.appendChild(row);
    }
    list.appendChild(box);
  }

  function renderRead() {
    const sg = SIGNS[reading];
    if (!sg) return;
    $('read-where').textContent = `A glimmer · ${MAPS[sg.map].name}`;
    $('read-title').textContent = sg.title;
    $('read-text').textContent = sg.after && world.afterWish() ? sg.after : sg.text;
    $('read-note').textContent = `A sliver of the fallen star, and it remembers what it saw. Kept in your journal for every class and every life (${world.player.signs.length} of ${SIGN_IDS.length} found). Press J to see them again.`;
  }

  /** (1.0) A quest's kind, as a small coloured tag (Main Story, New Content, Side Story, Side Quest, Repeatable). */
  function catBadge(q) {
    const c = QUEST_CATS[q.cat] || QUEST_CATS.side;
    return `<span class="qcat qcat-${q.cat}" title="${esc(c.note)}">${c.icon} ${c.name}</span>`;
  }
  /**
   * (1.0) What you could take up now, by kind (the main story first), who gives it and where; and when the main
   * story next goes on, if it is waiting for a level.
   */
  /** (1.27.2) A quest not yet taken can be pinned to the tracker's Focus too: to find who has it, or what it waits for. */
  function availPin(id) {
    const key = 'q:' + id, on = questPins.pinned(key);
    return `<button type="button" class="jq-pin avail-pin${on ? ' on' : ''}" data-jpin="${key}" title="${on ? 'Unpin from the tracker\'s Focus' : 'Pin to the tracker\'s Focus: it shows who has it (and the quest trail leads there once it opens)'}">${on ? '★ Pinned' : '☆ Pin'}</button>`;
  }
  function renderAvailable() {
    const p = world.player;
    if (!$('journal-avail').dataset.bound) {
      $('journal-avail').dataset.bound = '1';
      $('journal-avail').addEventListener('click', (e) => {
        const b = e.target.closest('[data-jpin]');
        if (!b) return;
        questPins.pin(b.dataset.jpin);
        renderAvailable();
        sfx.ui && sfx.ui();
      });
    }
    const groups = {};
    for (const id of QUEST_IDS) {
      const q = QUESTS[id];
      const st = p.quests[id];
      if (st && !(q.repeat && st.s === 'done')) continue;
      if (!world.questOpen(id)) continue;
      (groups[q.cat] = groups[q.cat] || []).push(q);
    }
    // the main story's next step, if it waits for a level
    let next = null;
    for (const id of QUEST_IDS) {
      const q = QUESTS[id];
      if (q.cat !== 'main' || p.quests[id] || q.act3) continue;
      if (q.after && world.questState(q.after) !== 'done') continue;
      if (!world.questOpen(id)) { next = q; break; }
    }
    const order = ['main', 'special', 'feature', 'story', 'side', 'repeat']; // (1.20) Special Quests next to the story
    const html = [];
    for (const cat of order) {
      const list = groups[cat] || [];
      if (!list.length && !(cat === 'main' && next)) continue;
      const c = QUEST_CATS[cat];
      html.push(`<div class="avail-head qcat-${cat}">${c.icon} ${c.name}<small>${esc(c.note)}</small></div>`);
      for (const q of list) html.push(`<div class="avail">${availPin(q.id)}<b>${esc(q.name)}</b><small>level ${q.level} · ${esc(NPCS[world.questTaker(q.giver)].name)}, in ${townOf(world.questTaker(q.giver))}</small></div>`);
      if (cat === 'main' && next && !list.length) html.push(`<div class="avail locked">${availPin(next.id)}<b>${esc(next.name)}</b><small>The main story goes on at level ${questOpensAt(next)} (you are ${p.level}) · ${esc(NPCS[world.questTaker(next.giver)].name)}</small></div>`);
    }
    $('journal-avail').innerHTML = html.join('') || '<p class="setting-desc">Nothing new to take up just now. Look again after your next level, or the next part of the main story.</p>';
  }
  /**
   * (1.74.25) Goals (ui/goals.js): every long chase, how far along, and the next step of each; ☆ puts one on the tracker
   * (one at a time: the tracker shows one next goal). Ko Ko: "still a lack of worthy goals for players to chase ... hard
   * for players to track and chase completion".
   */
  /**
   * (1.77) The Chain Codex (sim/codex.js): this subclass's four hidden pairs, a hint for each not yet found, the whole
   * entry once it has gone off; and how far along the class's other subclasses are.
   */
  function renderCodex() {
    const el = $('journal-codex');
    if (!el || !world) return;
    const p = world.player, spec = p.spec, L = spec && CODEX_ENTRIES[spec];
    const nm = (k) => (world.kit && world.kit[k] ? world.kit[k].name : k.toUpperCase());
    if (!L) { el.innerHTML = '<p class="codex-none">Choose a subclass: each has four hidden pairs of skills to find. One skill, then another, and something happens that neither does alone.</p>'; return; }
    const found = (E) => !!(p.codex && p.codex[spec] && p.codex[spec][E.id]);
    const n = L.filter(found).length;
    const others = specsFor(world.cls).filter((s2) => s2 !== spec && CODEX_ENTRIES[s2]).map((s2) => `${esc(SPECS[s2].name)} ${codexFound(p, s2)} of ${CODEX_ENTRIES[s2].length}`).join(' &middot; ');
    el.innerHTML = `<p class="codex-head"><b>${esc(SPECS[spec].name)}: ${n} of ${L.length} found.</b> One skill, then another within ${CODEX.window} seconds, and something happens that neither does alone. Nothing on the skills says which.${others ? `<br><small>${others}</small>` : ''}</p>`
      + L.map((E) => found(E)
        ? `<div class="codex-entry found"><b>${esc(E.name)}</b><span>${esc(nm(E.first))}, then ${esc(nm(E.then))}</span><p>${esc(E.text)}</p></div>`
        : `<div class="codex-entry"><b>Not yet found</b><p><i>${esc(E.hint)}</i></p></div>`).join('')
      + `<p class="codex-foot">All four: the title ${esc(TITLE_BY_ID['codex_' + spec] ? TITLE_BY_ID['codex_' + spec].name : '')}. All ${CODEX_ALL}: Keeper of the Codex.</p>`;
  }
  function renderGoals() {
    const all = goalsFor(world), pinned = all.find((g) => questPins.pinned('g:' + g.id)), shown = nextGoal(world, pinned && pinned.id);
    const row = (g) => {
      const pc = Math.max(0, Math.min(100, (g.have / Math.max(1, g.need)) * 100)), on = questPins.pinned('g:' + g.id);
      const pin = g.open && !g.done ? `<button type="button" class="jq-pin${on ? ' on' : ''}" data-gpin="${g.id}" title="${on ? 'Unpin: the tracker picks the next goal again' : 'Pin: show this on the tracker as your next goal'}">${on ? '★' : '☆'}</button>` : '';
      return `<div class="goal-row${g.done ? ' done' : ''}${g.open ? '' : ' closed'}${shown && shown.id === g.id ? ' next' : ''}">${pin}<b>${esc(g.name)}</b><span class="goal-n">${g.done ? 'Done' : `${g.have.toLocaleString()} of ${g.need.toLocaleString()}`}</span><i class="goal-bar"><i style="width:${g.done ? 100 : pc.toFixed(1)}%"></i></i><small>${esc(g.next)}</small></div>`;
    };
    const head = shown ? `<p class="setting-desc">On the tracker now: <b>${esc(shown.name)}</b>${pinned && pinned.id === shown.id ? ' (pinned)' : ''}. Pin another with ☆.</p>` : `<p class="setting-desc">${world.player.level < GOAL_FROM ? 'Until level 100 the main story is your next goal. ' : ''}Pin any goal with ☆ to show it on the tracker.</p>`;
    $('journal-goals').innerHTML = head + GOAL_GROUPS.map((G) => {
      const list = all.filter((g) => g.group === G.id);
      return list.length ? `<h4 class="coll-h">${G.name} <span>${list.filter((g) => g.done).length} of ${list.length} done</span></h4><p class="goal-note">${esc(G.note)}</p>${list.map(row).join('')}` : '';
    }).join('');
    if (!$('journal-goals').dataset.bound) {
      $('journal-goals').dataset.bound = '1';
      $('journal-goals').addEventListener('click', (e) => {
        const b = e.target.closest('[data-gpin]');
        if (!b) return;
        const key = 'g:' + b.dataset.gpin, was = questPins.pinned(key);
        for (const g of goalsFor(world)) if (questPins.pinned('g:' + g.id)) questPins.pin('g:' + g.id); // one at a time
        if (!was) questPins.pin(key);
        const keep = $('journal-goals').scrollTop;
        renderGoals();
        $('journal-goals').scrollTop = keep;
        hud.trackHtml = null;
        sfx.ui && sfx.ui();
      });
    }
  }
  /** (1.9.10) Everything there is to collect, what this hero has, and how to get the rest. */
  /**
   * (2.20.3) Boss trophies: every boss with a room of its own, with the hero's best grade and time on it (bossBest).
   * Ko Ko chose "Collections" from the list of what to add; the grades were kept since 2.16.0 but shown only on a
   * boss's own card, one at a time. A boss not yet beaten is not named (no spoilers): it is a "???" until it falls.
   */
  function bossTrophies(p) {
    const best = p.bossBest || {}, mm = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
    const order = 'SABCD';
    const rooms = Object.values(MAPS).filter((m) => m.bossOnly && m.boss && ENEMIES[m.boss] && !m.gauntlet);
    const seen = new Set(), out = [];
    for (const m of rooms.sort((a, b) => (a.level || 0) - (b.level || 0))) {
      if (seen.has(m.boss)) continue;
      seen.add(m.boss);
      const mine = Object.entries(best).filter(([k]) => k.split(':')[0] === m.boss).map(([, v]) => v).sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g) || a.t - b.t)[0];
      out.push(mine ? { name: `${ENEMIES[m.boss].name} · ${mine.g}`, how: '', own: true, yours: `Best grade ${mine.g} in ${mm(mine.t)}${mine.n > 1 ? ` · beaten ${mine.n} times` : ''}` } : { name: '???', how: 'A boss not beaten yet', own: false });
    }
    return out;
  }
  function renderCollection() {
    const p = world.player;
    const sec = (title, list) => {
      const got = list.filter((x) => x.own).length;
      return `<h4 class="coll-h">${title} <span>${got} of ${list.length}</span></h4><div class="coll-grid">${list.map((x) => `<div class="coll-item${x.own ? ' own' : ''}"><b>${esc(x.name)}</b><span>${x.own ? esc(x.yours || 'Yours') : esc(x.how)}</span></div>`).join('')}</div>`;
    };
    const stickerHow = (S) => S.free ? 'Everyone has it' : S.boss ? `Beat ${ENEMIES[S.boss] ? ENEMIES[S.boss].name : S.boss} on Nightmare` : S.breach ? `Seal a level ${S.breach} Breach` : S.festival ? 'The Frostlight Festival stall' : '';
    $('journal-coll').innerHTML = '<p class="setting-desc">Everything you can earn to show off, and how. Stickers, companions and titles are on the emote wheel (Shift+X); glows on the gear screen.</p>'
      + sec('Boss trophies', bossTrophies(p)) // (2.20.3)
      + sec('Wishkin shapes', COMPANIONS.filter((C) => stickerShown(C, !!p.wishkin && C.ok(p))).map((C) => ({ name: C.name, how: p.wishkin ? C.how : `${C.how} (meet the Wishkin first: Pip's Special Quest)`, own: !!p.wishkin && C.ok(p) }))) // (1.20)
      + sec('Titles', titlesShown(p).map((T) => ({ name: T.name, how: T.how, own: T.ok(p) })))
      + sec('Weapon glows', Object.entries(GLOWS).map(([id, G]) => ({ name: G.name, how: G.how, own: (p.glows || []).includes(id) })))
      + sec('Stickers', STICKERS.filter((S) => !S.free && stickerShown(S, hasSticker(p, S.id))).map((S) => ({ name: S.name, how: stickerHow(S), own: hasSticker(p, S.id) })));
  }

  /**
   * (2.5.1) The Guide (H), MapleStory's: the next step, the next job, where to level, bosses to beat, the quests for the
   * level (ui/guidepage.js). Go: the Waygate there (or to its town, whose trail walks you on); Follow: the quest's trail.
   */
  function renderGuide() {
    const g = guidePage(world), p = world.player, root = $('guide-body');
    const mapN = (id) => (MAPS[id] ? MAPS[id].name : id);
    const goBtn = (to, label = 'Go') => (to ? `<button type="button" class="gd-go" data-go="${esc(to)}" title="The Waygate to ${esc(mapN(to))}">${label}${to !== 'town' && MAPS[to] && MAPS[to].safe ? ` (${esc(mapN(to))})` : ''}</button>` : `<span class="gd-far" title="Walk there first: the Waygate opens it once you have been">Walk there</span>`);
    const S = g.step;
    let next = '<p class="setting-desc">Nothing to point you at just now.</p>';
    if (S && S.kind === 'quest') {
      const q = QUESTS[S.id];
      const what = S.ready ? 'Hand it in' : S.take ? `Take it from ${NPCS[q.giver] ? esc(NPCS[q.giver].name) : 'its giver'}` : 'In hand';
      next = `<div class="gd-next"><b>${S.job ? 'Job advancement: ' : S.main ? 'Story: ' : ''}${esc(q.name)}</b><span>${what} · level ${q.level || 1}${S.wait ? ` · the story goes on at level ${S.wait}` : ''}</span><button type="button" class="gd-go" data-follow-q="${esc(S.id)}">Follow</button></div>`;
    } else if (S && S.kind === 'train') {
      next = `<div class="gd-next"><b>Level up in ${esc(mapN(S.map))}</b><span>The best map for your level${S.wait ? ` · the story goes on at level ${S.wait}` : ''}</span>${goBtn(S.go)}</div>`;
    }
    const J = g.job;
    const job = J.next ? `<div class="gd-job"><b>${esc(J.next.name)} at level ${J.next.at}</b><span>${J.held ? `${esc(J.held.name)} now · ` : ''}level ${g.level}${J.next.id === 'j5' ? ' · Job Advancement comes with it' : ''}</span><i style="width:${(J.pct * 100).toFixed(1)}%"></i></div>` : `<div class="gd-job"><b>Every job taken</b><span>level ${g.level}</span><i style="width:100%"></i></div>`;
    const maps = g.maps.length ? g.maps.map((m) => `<div class="gd-row"><b>${esc(m.name)}</b><span>level ${m.level}${m.here ? ' · you are here' : ''}</span>${m.here ? '' : goBtn(m.go)}</div>`).join('') : '<p class="setting-desc">None open yet.</p>';
    const bosses = g.bosses.length ? g.bosses.map((b) => `<div class="gd-row"><b>${esc(b.name)}</b><span>level ${b.level} · ${b.beaten ? 'beaten: again for its loot' : 'not beaten yet: its first win pays most'} · ${esc(b.doorName)}</span>${goBtn(b.go)}</div>`).join('') : '<p class="setting-desc">None near your level yet.</p>';
    const quests = g.quests.length ? g.quests.map((q) => `<div class="gd-row"><b>${q.main ? 'Story: ' : ''}${esc(q.name)}</b><span>level ${q.level} · ${q.ready ? 'ready to hand in' : q.have ? 'in hand' : `from ${esc(q.giver || 'its giver')}`}${q.blocked ? ' · not ready yet' : ''}</span><button type="button" class="gd-go" data-follow-q="${esc(q.id)}">Follow</button></div>`).join('') : '<p class="setting-desc">None for your level: level on the maps above.</p>';
    // (2.20.1) This week: what the whole server shares (the World Boss, the Gauntlet) and where you stand, one row each
    const wkN = hallWeek(Date.now()), wbR = wbNow(p.worldBoss, dayOf(Date.now()), wkN), gR = cleanGauntlet(p.gauntlet);
    const ringBtn = `<button type="button" class="gd-go" data-ring>${world.map && world.map.id === 'town' ? 'Open' : 'Go'}</button>`;
    const week = (p.level >= WORLD.minLevel
      ? `<div class="gd-row"><b>World Boss: ${esc(worldBossName(wkN))}</b><span>${Math.max(0, WORLD.strikes - wbR.used)} of ${WORLD.strikes} strikes left today · ${wbR.pts.toLocaleString('en-US')} points this week</span>${ringBtn}</div>
         <div class="gd-row"><b>The Echo Gauntlet</b><span>six bosses, the same for everyone · ${gR.week === wkN && gR.floors ? `your best this week: ${gR.floors} of ${GAUNTLET.floors}` : 'no run yet this week'}</span>${ringBtn}</div>`
      : `<p class="setting-desc">The World Boss and the Echo Gauntlet open at level ${WORLD.minLevel}, at the Echo Ring in Haven.</p>`)
      + `<div class="gd-row"><b>Rankings</b><span>every hero on the server, by level and Combat Power</span><button type="button" class="gd-go" data-ranks>Open</button></div>`;
    root.innerHTML = `<h3 class="gd-h">Next</h3>${next}<h3 class="gd-h">Your next job</h3>${job}<h3 class="gd-h">Where to level</h3>${maps}<h3 class="gd-h">Bosses to beat</h3>${bosses}<h3 class="gd-h">This week</h3>${week}<h3 class="gd-h">Quests for your level</h3>${quests}<p class="setting-desc gd-wiki">Every class, skill and boss is on <a href="https://afterwish.stunnedgames.net/wiki/" target="_blank" rel="noopener">the wiki</a>.</p>`;
    for (const b of root.querySelectorAll('[data-ring]')) b.addEventListener('click', () => { if (world.map && world.map.id === 'town') { talkTo = 'ringstones'; talkNote = ''; setMode('talk'); } else { setMode('play'); applyNow({ type: 'travel', to: 'town' }); hud.hint('The Echo Ring is on the west side of Haven.', 6); } });
    for (const b of root.querySelectorAll('[data-ranks]')) b.addEventListener('click', () => { setMode('play'); rankings.toggle(true); });
    for (const b of root.querySelectorAll('[data-go]')) b.addEventListener('click', () => { const to = b.dataset.go; setMode('play'); if (!world.map || world.map.id !== to) applyNow({ type: 'travel', to }); });
    // (2.6.3) Follow on a quest not taken yet led nowhere (the tracker forgets a follow it has no row for, and the trail
    // stayed on the story): it now leads to whoever gives it, and once taken, on along the quest's own way
    // (2.15.0) Ko Ko: "clicking follow on the guide should open the npc dialog and auto path to location needed": Follow
    // starts Walk there at once (it opens the talk with whoever gives the quest, or walks the quest's way)
    for (const b of root.querySelectorAll('[data-follow-q]')) b.addEventListener('click', () => { const id = b.dataset.followQ; if (world.player.quests[id]) { questSeek = null; questPins.follow('q:' + id); } else questSeek = id; hud.trackHtml = null; setMode('play'); trailFrame(performance.now(), true); later(120, () => {
      if (mode !== 'play' || world.mode !== 'explore' || autoWalk) return;
      if (trailNow) { startAutoWalk(); return; }
      // already beside whoever gives it: straight into the talk
      const giver = !world.player.quests[id] && QUESTS[id] && world.questTaker(QUESTS[id].giver);
      const o = giver && world.interactables().find((x) => x.id === giver);
      if (o && Math.hypot(o.x - world.player.x, o.z - world.player.z) < 8) { talkTo = giver; talkNote = ''; setMode('talk'); }
    }); });
    void p;
  }

  function renderJournal() {
    const p = world.player;
    const qs = [];
    let done = 0;
    // (1.13.8) by kind (the main story first), with what you pinned on top and what you hid at the bottom; each
    // can be pinned to the tracker's Focus (★) or hidden from the tracker
    const card = (id, st, q) => {
      const need = world.questNeed(q), key = 'q:' + id, pinned = questPins.pinned(key), hidden = questPins.hidden(key);
      const tools = `<span class="jq-tools"><button type="button" class="jq-pin${pinned ? ' on' : ''}" data-jpin="${key}" title="${pinned ? 'Unpin from the tracker\'s Focus' : 'Pin to the tracker\'s Focus'}">${pinned ? '★ Pinned' : '☆ Pin'}</button><button type="button" class="jq-hide${hidden ? ' on' : ''}" data-jhide="${key}" title="${hidden ? 'Show it in the tracker again' : 'Hide it from the tracker (it stays here)'}">${hidden ? 'Show' : 'Hide'}</button></span>`;
      return `<div class="quest ${st.s === 'ready' ? 'ready' : ''}${hidden ? ' muted' : ''}"><div class="jq-top">${catBadge(q)}${tools}</div><h4>${esc(q.name)}<small>${NPCS[world.questTaker(q.giver)].name}</small></h4><div class="goal">${st.s === 'ready' ? 'Done. Return to ' + NPCS[world.questTaker(q.giver)].name + ' in ' + townOf(world.questTaker(q.giver)) + '.' : questStepsHtml(questSteps(world, id, q, st), esc)}</div><div class="rewards">Reward: ${rewardText(id)}</div></div>`;
    };
    const pinnedQ = [], hiddenQ = [], byCat = {};
    for (const id of QUEST_IDS) {
      const st = p.quests[id];
      const q = QUESTS[id];
      if (!st) continue;
      if (st.s === 'done') { done++; continue; }
      const key = 'q:' + id;
      const list = questPins.hidden(key) ? hiddenQ : questPins.pinned(key) ? pinnedQ : (byCat[QUEST_CATS[q.cat] ? q.cat : 'side'] = byCat[QUEST_CATS[q.cat] ? q.cat : 'side'] || []);
      list.push(card(id, st, q));
    }
    const head = (name, n, note = '') => `<div class="jq-head">${name} <i>${n}</i>${note ? `<small>${note}</small>` : ''}</div>`;
    if (pinnedQ.length) qs.push(head('★ Pinned', pinnedQ.length, 'Shown in the tracker\'s Focus tab'), ...pinnedQ);
    for (const cat of Object.keys(QUEST_CATS)) if (byCat[cat]) qs.push(head(`${QUEST_CATS[cat].icon} ${QUEST_CATS[cat].name}`, byCat[cat].length), ...byCat[cat]);
    if (hiddenQ.length) qs.push(`<details class="jq-hidden"><summary>${head('Hidden from the tracker', hiddenQ.length)}</summary>${hiddenQ.join('')}</details>`);
    if (!$('journal-quests').dataset.bound) {
      $('journal-quests').dataset.bound = '1';
      $('journal-quests').addEventListener('click', (e) => {
        const b = e.target.closest('[data-jpin], [data-jhide]');
        if (!b) return;
        if (b.dataset.jpin) questPins.pin(b.dataset.jpin);
        else questPins.hide(b.dataset.jhide);
        const keep = $('journal-quests').scrollTop;
        renderJournal();
        $('journal-quests').scrollTop = keep;
        sfx.ui && sfx.ui();
      });
    }
    const waiting = ['wren', 'bram', 'odile', 'lark', 'pip'].filter((n) => world.npcMarker(n) === '!').map((n) => NPCS[n].name);
    const wait = world.actThreeWait ? world.actThreeWait() : null; // (0.70.4) why Wren has nothing yet
    const waitText = {
      unwish: "Wren's last story begins after the Unwish: at the Starwell, with the Asker gone, press in an Unwishing Glass and want nothing.",
      rebirth: 'Wren has more to tell, but only to one who has begun again: rebirth once (Talents, under Rebirth), then come back to her at level 100. The Deep stays open to you.',
      level: 'Wren has more to tell you at level 100.',
    }[wait];
    $('journal-quests').innerHTML = (waitText ? `<div class="quest next"><h4>What comes next<small>Wren</small></h4><div class="goal">${esc(waitText)}</div></div>` : '') + (qs.join('') || '<p class="setting-desc">No quests in hand.</p>')
      + (waiting.length ? `<p class="setting-desc">Work waiting in Haven: ${waiting.join(', ')}.</p>` : '')
      + `<p class="setting-desc">${done} quest${done === 1 ? '' : 's'} completed.</p>`;
    renderAvailable();
    renderCollection();
    renderGoals();
    renderCodex(); // (1.77)
    $('journal-lore-head').textContent = `Glimmers found · ${p.signs.length} of ${SIGN_IDS.length}`;
    // (1.7) the story so far, in plain words, as far as this hero has come
    // (everything up to the furthest part reached: a reborn hero has the early quests to do again, but has lived them)
    const reached = STORY_SO_FAR.reduce((m, s, i) => (!s.after || world.questState(s.after) === 'done' || (s.after === 'unwish' && world.afterWish()) ? i : m), 0);
    const told = STORY_SO_FAR.slice(0, reached + 1);
    $('journal-story').innerHTML = told.map((s) => `<div class="so-far"><h4>${esc(s.title)}</h4><p>${esc(s.text)}</p></div>`).join('') + (told.length < STORY_SO_FAR.length ? '<p class="setting-desc">More is written here as the story goes on.</p>' : '<p class="setting-desc">The page after this one is blank. Not empty: blank, the way a page is before someone writes on it.</p>'); // (1.12.1) the end of Chapter 2 leaves the book open
    $('journal-lore').innerHTML = SIGN_IDS.map((id) => {
      const sg = SIGNS[id];
      return p.signs.includes(id)
        ? `<div class="lore"><b>${esc(sg.title)}</b><small>${MAPS[sg.map].name}</small><p>${esc(sg.text)}</p></div>`
        : `<div class="lore missing"><b>A glimmer not yet found</b><small>${p.visited.includes(sg.map) ? MAPS[sg.map].name : 'Somewhere further up the road'}</small></div>`;
    }).join('');
  }

  // --------------------------------------------------------- the Casebook (0.56)
  const book = () => account.casebook;
  function openCasebook() {
    const b = book();
    b.unread = 0;
    caseBadge();
    saveBook();
    if (!caseSel) caseSel = Casebook.firstPage(b);
    renderCasebook();
  }
  let caseWorld = 0; // (0.66) the world Ex Voto shows drop rates for (0: yours)
  function renderCasebook() {
    const b = book();
    const visited = world.player.visited || [];
    const detail = !!settings.caseDetail !== caseShift; // Shift flips whichever view is set
    const list = Casebook.listHtml(b, caseSel, visited);
    $('case-list').innerHTML = list.html;
    $('case-count').textContent = `${list.rested} of ${list.total} laid to rest`;
    $('case-detail').checked = !!settings.caseDetail;
    const p = world.player;
    const here = world.depthNow && world.depthNow() ? world.depthNow() : world.worldTier ? world.worldTier() : 1;
    const ctx = { tier: Math.min(5, here), world: caseWorld || (myTier() === NIGHTMARE_TIER ? NIGHTMARE_TIER : 0), chosen: !!caseWorld, luck: p && p.rebirth ? 0.04 * perkRank(p.rebirth, 'luck') : 0 }; // (0.61.2) for its drop rates; (0.66) any world I to X
    // (1.9.27) the world's events first: what they are and what they pay, by world tier (and the Tearglass exchange)
    const evItem = (id, label) => `<button type="button" class="case-item seen ${caseSel === id ? 'on' : ''}" data-case="${id}">${label}</button>`;
    $('case-list').innerHTML = `<h3>The world's events<small>what happens out there, and what it pays</small></h3>${evItem('ev:events', 'Meteors, shrines, Breaches')}${evItem('ev:breach', 'Breaches and Tearglass')}` + $('case-list').innerHTML;
    if (String(caseSel).startsWith('ev:')) {
      $('case-page').innerHTML = eventsPage(caseSel);
      for (const el of $('case-page').querySelectorAll('[data-buy]')) el.addEventListener('click', () => { applyNow({ type: 'breachBuy', id: el.dataset.buy }); renderCasebook(); });
      $('case-page').classList.remove('detail');
      return;
    }
    $('case-page').innerHTML = Casebook.pageHtml(b, caseSel, detail, visited, ctx);
    $('case-page').classList.toggle('detail', detail);
  }
  /** (1.9.27) Ex Voto's Events pages: the world's events, and the Breaches with their exchange. */
  function eventsPage(id) {
    const p = world.player;
    const tier = world.worldTier ? world.worldTier() : 1;
    const pct = (v) => `${Math.round(v * 100)}%`;
    const tiers = [1, 2, 3, 4, 5, 6].filter((t) => TIERS[t] && (CONFIG.NIGHTMARE_ON || t !== NIGHTMARE_TIER)); // (2.5.0)
    if (id === 'ev:events') {
      const rows = tiers.map((t) => {
        const P = EVENT_PAY[t], lv = t >= 2 ? breachLevelFor(t) : 0;
        return `<tr class="${t === tier ? 'on' : ''}${t === NIGHTMARE_TIER ? ' nm' : ''}"><th>${t === NIGHTMARE_TIER ? 'Nightmare' : `${tierLabel(t)}<small>${TIER_PLACES[t]}</small>`}</th><td>${P.fragments}</td><td>${P.dust}</td><td>${P.tickets}</td><td>${P.immortal ? pct(P.immortal) : '–'}</td><td>${lv ? `level ${lv} · ${breachPay(lv)}` : '–'}</td></tr>`;
      }).join('');
      return `<h3 class="case-name">The world's events<small>meteors, shrines and Unbound Breaches</small></h3>
        <p class="case-lore">Now and then something happens on the map you're on, and more often in the places past The Unmade. A banner says where; your map shows it. See it through and everyone there who helped is paid: a radiant chest where it happened, and what the table below says for how perilous the place is.</p>
        <h4>A meteor</h4><p class="case-rest">It lands with a warning circle (step out). A pack crawls out of the crater: clear all of it within ${Math.round(EVENTS.meteor.time / 60)} minutes.</p>
        <h4>A shrine</h4><p class="case-rest">Step into its ring to wake it, then hold it for ${EVENTS.shrine.hold} seconds while waves come at you. Leave it empty for ${EVENTS.shrine.grace} seconds and it goes dark.</p>
        <h4>An Unbound Breach <small>(once The Unmade has fallen)</small></h4><p class="case-rest">A tear opens. Stand at it and kill what pours through until it's sealed, before it closes by itself; its captain comes at half. It's as strong as the place it opens in, and it pays Tearglass as well (see Breaches and Tearglass).</p>
        <h4>What each pays, every hero there</h4>
        <table class="ev-pay"><thead><tr><th>Where</th><th>Immortal Fragments</th><th>Wishdust</th><th>Shards</th><th>An Immortal</th><th>Breach: level · Tearglass</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="setting-desc">Where you are now is ${tierLabel(tier)} (highlighted). Also ${pct(SIGIL.event)} a Remnant Sigil each time. An Immortal is what an Eternal is fed with. A Breach's Tearglass doubles for the first ${BREACH.daily} each day.</p>`;
    }
    // ev:breach
    const b = p.breach || {};
    const glass = (p.misc && p.misc.tearglass) || 0;
    const doubles = b.day === dayIndex(Date.now()) ? Math.max(0, BREACH.daily - (b.today || 0)) : BREACH.daily;
    const lv = breachLevelFor(tier);
    const wk = huntWeek(Date.now());
    const twists = breachTwists(wk).map((t, i) => `<li><b>${BREACH_TWISTS[t].name}</b> (level ${TWIST_AT[i]} and up): ${BREACH_TWISTS[t].desc}</li>`).join('');
    const onTier = (lvl) => tiers.find((t) => t >= 2 && breachLevelFor(t) >= lvl);
    const marks = BREACH_MILESTONES.map((m) => { const t = onTier(m.lv); return `<li class="ev-first">${(b.best || 0) >= m.lv ? '✓' : '○'} Level ${m.lv}${t ? ` (${tierLabel(t)})` : ''}: ${m.label}</li>`; }).join('');
    const shop = BREACH_SHOP.map((S) => `<button type="button" data-buy="${S.id}" ${glass < S.cost || (S.needBest && (b.best || 0) < S.needBest) ? 'disabled' : ''}><b>${S.name}</b><span>${S.desc}</span><em>${S.cost} Tearglass</em></button>`).join('');
    return `<h3 class="case-name">Unbound Breaches<small>and the Tearglass they pay</small></h3>
      <p class="case-lore">Since the tear opened, the Unbound push through wherever the world is thin. Once The Unmade has fallen a Breach is one of the world's events, in the places past it: it opens by itself, as strong as the place it opens in, and you seal it by killing what comes through.</p>
      <p class="case-counts">${tier >= 2 ? `Where you are (${tierShort(tier)}) a Breach is level ${lv}: ${breachPay(lv)} Tearglass, ${tearwovenChance(lv) ? `${pct(tearwovenChance(lv))} a Tearwoven piece (a set for any class)` : 'Tearwoven from Peril III (the Starwell)'}.` : 'Breaches open in the places past The Unmade (Asterfell, the Starwell, the Shattered Wilds) and in Lacuna, not here.'} Today's double pay: ${doubles} of ${BREACH.daily} left. Best sealed: ${b.best ? `level ${b.best}` : 'none yet'}.</p>
      <h4>Firsts</h4><ul class="case-tips">${marks}</ul>
      <h4>This week's twists</h4><ul class="case-tips">${twists}</ul>
      <h4>The exchange <small>· you have ${glass} Tearglass</small></h4>
      <div class="breach-shop ev-shop">${shop}</div>`;
  }
  function caseBadge() {
    const n = book().unread || 0;
    const el = $('casebook-badge');
    el.textContent = n > 9 ? '9+' : n;
    el.classList.toggle('hidden', !n);
  }
  function saveBook() {
    // Written on its own (a friend in a room or on a server never runs persist), a moment after it changes.
    if (caseSaveT) return;
    caseSaveT = setTimeout(() => {
      caseSaveT = null;
      if (!stale) storeAccount(account);
    }, 1500);
  }
  /** Something worth a page happened: note it, and say so if it opened something. */
  function caseNote(kind, type, extra) {
    if (watching || !type) return; // a replay of someone else's run teaches you nothing
    const line = Casebook.note(book(), kind, type, extra);
    saveBook();
    if (!line) return;
    hud.feedText(`${line} (B)`);
    caseBadge();
    if (mode === 'casebook') renderCasebook();
  }
  /** Bosses and enemies close enough to see. A few times a second is plenty. */
  function caseScan(now) {
    if (now < caseScanAt || watching || !world.enemies) return;
    caseScanAt = now + 400;
    const p = world.player;
    if (!p || p.dead) return;
    for (const e of world.enemies) {
      if (e.dead || !e.type || book().seen[e.type]) continue;
      if (Casebook.near(p, e.x, e.z, Casebook.RANGES.seen)) caseNote('seen', e.type);
    }
  }

  // --------------------------------------------------------- subclasses and talents
  /** (0.70.2) Is there something to borrow and a D or F slot still empty? */
  function borrowWaiting() {
    const p = world.player;
    if (world.trial || !world.borrowable || !p.borrowed) return false;
    return world.borrowable().length > 0 && (!p.borrowed.d || !p.borrowed.f);
  }
  /**
   * (2.6.3) A job advancement, celebrated: a card of its own, its name and every skill it brings, and the points to spend
   * on them. Ko Ko: "make sure ... getting job advancements is rewarding". It was a banner of a few seconds, the same as a
   * level-up's; the 4th Job (level 100) had none at all.
   */
  function jobCard(eyebrow, title, sub, tab, cp0, only) {
    try {
      const cp1 = hud.cpShown, gain = cp0 > 0 && cp1 > cp0 ? `<p class="jc-cp">Power ${cp0.toLocaleString()} → <b>${cp1.toLocaleString()}</b> (+${Math.round((cp1 / cp0 - 1) * 100)}%)</p>` : '';
      const tree = world.tree && world.tree();
      const list = only ? only.map((k) => ({ name: (world.kit[k] || {}).name, key: slotKey(k) || '' })).filter((x) => x.name) : tree ? tree.filter((t) => t.tab === tab && t.kind === 'active').map((t) => ({ name: t.name || (world.kit[t.slot] || {}).name, key: slotKey(t.slot) || '' })).filter((x) => x.name) : [];
      const pts = tree ? world.treePoints() : 0;
      let el = $('job-card-pop');
      if (!el) { el = document.createElement('div'); el.id = 'job-card-pop'; el.dataset.esc = '1'; document.body.appendChild(el); }
      el.innerHTML = `<div class="jc-card" role="dialog" aria-label="${esc(title)}"><small>${esc(eyebrow)}</small><h2>${esc(title)}</h2><p>${esc(sub)}</p>${gain}${list.length ? `<div class="jc-skills">${list.map((x) => `<span><b>${esc(x.name)}</b>${x.key ? `<kbd>${esc(x.key.toUpperCase())}</kbd>` : ''}</span>`).join('')}</div>` : ''}${pts > 0 ? `<p class="jc-pts">${pts} skill point${pts === 1 ? '' : 's'} to spend: <b>Skills</b> (L)</p>` : ''}<div class="jc-foot">${pts > 0 ? '<button type="button" class="primary jc-open">Open Skills</button>' : ''}<button type="button" class="ghost jc-ok">Got it</button></div></div>`;
      el.classList.remove('hidden', 'out'); void el.offsetWidth; el.classList.add('on');
      const close = () => { el.classList.add('hidden'); el.classList.remove('on'); clearTimeout(el._t); lastTutEnd = performance.now(); }; // (the next lesson waits a minute after it)
      el.querySelector('.jc-ok').addEventListener('click', close);
      const op = el.querySelector('.jc-open');
      if (op) op.addEventListener('click', () => { close(); if (mode === 'play') { talentsView = 'skills'; setMode('talents'); later(300, () => teach('skills')); } }); // (its lesson, now that the window is open)
      clearTimeout(el._t); el._t = setTimeout(close, 15000);
      hud.screenFlash(0.6);
    } catch (e) { /* a card is a nicety: never in the way of the game */ }
  }
  function talentBadge() {
    const p = world.player;
    // A Weekly Echo build is set on its own screen before the run, so nothing to spend here.
    const perkable = p.rebirth && PERK_IDS.some((id) => perkRank(p.rebirth, id) < PERKS[id].max && p.rebirth.marks >= PERKS[id].cost) ? 1 : 0; // Starmarks to spend (0.43)
    const borrow = borrowWaiting() ? 1 : 0; // (0.70.2) a borrowed skill slot still empty
    const n = world.trial ? 0 : !p.spec && p.level >= CONFIG.SPEC_LEVEL ? '!' : (p.ap && p.ap.free > 0 ? p.ap.free : 0) + (p.spec ? world.talentPoints() : 0) + (hyperFree(p.level, p.hyper) > 0 && HYPER_IDS.some((k) => { const c = hyperNextCost(p.hyper, k); return c != null && c <= hyperFree(p.level, p.hyper); }) ? 1 : 0) + perkable + borrow; // (level 200) a Hyper Stat level that can be bought
    const b = $('talent-badge');
    b.textContent = typeof n === 'number' && n > 99 ? '99+' : n;
    b.classList.toggle('alert', n === '!'); // (1.101) a choice waiting: the gold coin
    b.classList.toggle('hidden', !n);
  }

  /**
   * (level 200) STR, DEX, INT and LUK (sim/apstats.js): 5 AP a level. (14 Dec, 20:06) Ko Ko: "Auto assign stats should be
   * a button rather than a toggle, just like maple", and the window easier to read: four big rows, AP to place, Auto
   * Assign; Hyper Stats a small pop-up of its own from here ("without a need for icons").
   */
  function renderAp() {
    const p = world.player;
    const panel = $('ap-panel');
    const show = !!p.ap && !world.trial;
    panel.classList.toggle('hidden', !show);
    if (!show) return;
    const [main, sec] = mainStats(world.cls, p.spec);
    const st = p.stats || {};
    const rows = AP_STATS.map((k) => {
      const gear = Math.round((st[k] || 0) - p.ap[k]);
      const role = k === main ? 'main' : k === sec ? 'secondary' : '';
      const from = `${p.ap[k].toLocaleString()} from AP${gear > 0 ? ` + ${gear.toLocaleString()} from gear` : ''}`;
      return `<div class="st-row${role ? ' ' + (k === main ? 'is-main' : 'is-sec') : ''}" title="${esc(from)}"><span class="st-name">${AP_NAMES[k]}</span><span class="st-role">${role}</span><span class="st-val">${Math.round(st[k] || p.ap[k]).toLocaleString()}</span><span class="st-btns">${[1, 5].map((n) => `<button type="button" class="st-add" data-ap="${k}" data-n="${n}" ${p.ap.free < n ? 'disabled' : ''} aria-label="Put ${n} AP into ${AP_NAMES[k]}">+${n}</button>`).join('')}</span></div>`;
    }).join('');
    const hyperOpen = p.level > HYPER_FROM;
    const hyFree = hyperOpen ? hyperFree(p.level, p.hyper) : 0;
    const cost = apResetCost(p.level), scrolls = (p.misc && p.misc.apScroll) || 0; // (2.19.0) an AP Reset Scroll is used before gold
    panel.innerHTML = `<div class="st-win">
      <div class="st-top"><h3>Ability Points</h3><span class="st-ap">AP <b>${p.ap.free}</b></span></div>
      <p class="st-help">Your main stat (${AP_NAMES[main]}) counts four times toward damage, your secondary (${AP_NAMES[sec]}) once: put your AP in ${AP_NAMES[main]} (Auto Assign does). ${AP_NAMES[sec]} comes from gear. The other two do nothing for you.</p>
      <div class="st-rows">${rows}</div>
      <div class="st-foot">
        <button type="button" class="st-auto${p.ap.free > 0 ? ' ready' : ''}" ${p.ap.free > 0 ? '' : 'disabled'} title="Place every free AP into your main stat">Auto Assign</button>
        ${hyperOpen ? `<button type="button" class="st-hyper" title="Hyper Stats: points from every level past ${HYPER_FROM}">Hyper Stats${hyFree > 0 ? ` <i>${hyFree.toLocaleString()}</i>` : ''}</button>` : ''}
        <button type="button" class="st-reset ghost tiny" ${scrolls > 0 || (p.gold || 0) >= cost ? '' : 'disabled'}>${scrolls > 0 ? `Reset AP · scroll (${scrolls})` : `Reset AP · ${cost.toLocaleString()} gold`}</button>
      </div>
    </div>`;
    // (14 Dec) Sigils: one for each Depth and one for Caelum, found by walking in, grown by each area's daily mission
    const sig = p.sig || {}, owned = SIGIL_IDS.filter((id) => sig[id]);
    if (owned.length) {
      const day = Math.floor(Date.now() / 86400000), today = p.sigDay && p.sigDay.day === day ? p.sigDay : { kills: {}, done: {} };
      const rows = owned.map((id) => {
        const S = sig[id], nx = sigilNext(S.lv), done = !!today.done[id], k = today.kills[id] || 0;
        return `<div class="sg-row"><span class="sg-name">${esc(SIGILS[id].short)}<small>${esc(SIGILS[id].name)}</small></span><span class="sg-lv">Lv. ${S.lv}<small>/${SIGIL_MAX}</small></span><span class="sg-bar" title="${S.lv >= SIGIL_MAX ? 'At its top' : `${S.xp} of ${nx} to level ${S.lv + 1}`}"><i style="width:${S.lv >= SIGIL_MAX ? 100 : Math.min(100, (S.xp / nx) * 100)}%"></i></span><span class="sg-day${done ? ' done' : ''}">${done ? 'Done today' : `Today ${k}/${SIGIL_DAILY.kills}`}</span><span class="sg-res">${sigilForce(S.lv)}</span></div>`;
      }).join('');
      const box = document.createElement('div');
      box.className = 'st-win sg-win';
      box.innerHTML = `<div class="st-top"><h3>Sigils</h3><span class="st-ap">Resonance <b>${resonance(sig)}</b></span></div>
        <p class="st-help">Each Depth asks for Resonance, and Caelum too. Defeat ${SIGIL_DAILY.kills} enemies in a Sigil's area each day and it grows (+${SIGIL_DAILY.gain}); each level adds 10 Resonance and 1 ${AP_NAMES[main]}.</p>
        <div class="sg-rows">${rows}</div>`;
      panel.appendChild(box);
    }
    for (const b of panel.querySelectorAll('[data-ap]')) b.addEventListener('click', () => { applyNow({ type: 'apSpend', stat: b.dataset.ap, n: Number(b.dataset.n) }); renderTalents(); });
    panel.querySelector('.st-auto').addEventListener('click', () => { applyNow({ type: 'apAuto' }); renderTalents(); });
    const hy = panel.querySelector('.st-hyper');
    if (hy) hy.addEventListener('click', () => { sfx.ui(); openHyper(); });
    panel.querySelector('.st-reset').addEventListener('click', () => confirmModal({ title: 'Reset your AP?', html: scrolls > 0 ? `<p>Every AP comes back to place again. This uses one <b>AP Reset Scroll</b> (you have ${scrolls}); no gold.</p>` : `<p>Every AP comes back to place again, for <b>${cost.toLocaleString()} gold</b>.</p>`, ok: 'Reset', onOk: () => { applyNow({ type: 'apReset' }); renderTalents(); } }));
  }

  /**
   * (14 Dec, 20:06) A small pop-up window over the game (Hyper Stats, Link Skills): a title, its body, Close. Esc closes
   * it (data-esc), as it does every window.
   */
  function miniPop(id, title, fill) {
    let box = $(id);
    if (!box) {
      box = document.createElement('div');
      box.id = id;
      box.className = 'mini-pop hidden';
      box.dataset.esc = '1';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', title);
      box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.mp-close')) { box.classList.add('hidden'); sfx.ui(); } });
      document.body.appendChild(box);
    }
    box.innerHTML = `<div class="mp-card"><div class="mp-head"><h3>${esc(title)}</h3><button type="button" class="ghost tiny mp-close">Close <kbd>Esc</kbd></button></div><div class="mp-body"></div></div>`;
    fill(box.querySelector('.mp-body'));
    box.classList.remove('hidden');
    tooltip.hide();
    return box;
  }
  const popOpen = (id) => $(id) && !$(id).classList.contains('hidden');

  /**
   * (level 200) Hyper Stats (sim/hyper.js, as MapleStory's): from level 101 each level gives points, and each level of a
   * stat costs more than the last, up to 15. (14 Dec) A small pop-up from the stat window, a row a stat, no icons.
   */
  function openHyper() {
    miniPop('hyper-pop', 'Hyper Stats', (body) => fillHyper(body));
    if (CONFIG.SYSTEM_TUTORIALS) teach('hyper');
  }
  function fillHyper(body) {
    const p = world.player;
    const free = hyperFree(p.level, p.hyper), all = hyperPointsAt(p.level);
    const rows = HYPER_IDS.map((k) => {
      const st = HYPER[k], n = (p.hyper && p.hyper[k]) || 0, cost = hyperNextCost(p.hyper, k);
      const next = cost == null ? `${st.name} is at its top` : `Level ${n + 1}: ${hyperText(k, n + 1)}, for ${cost} point${cost === 1 ? '' : 's'}`;
      return `<div class="hy-row${n ? ' some' : ''}"><span class="hy-name">${st.name}</span><span class="hy-lv">${n}<small>/${HYPER_MAX}</small></span><span class="hy-now">${n ? hyperText(k, n) : '—'}</span><button type="button" class="hy-add" data-hy="${k}" ${cost == null || free < cost ? 'disabled' : ''} title="${esc(next)}" aria-label="${esc(next)}">${cost == null ? 'Max' : `+ <small>${cost}</small>`}</button></div>`;
    }).join('');
    const spent = HYPER_IDS.some((k) => p.hyper && p.hyper[k] > 0);
    const glass = (p.misc && p.misc.glass) || 0, gold = hyperResetCost(p.hyperResets || 0);
    body.innerHTML = `<div class="hy-pts">Points <b>${free.toLocaleString()}</b> <small>of ${all.toLocaleString()}</small></div>
      <p class="st-help">Each level of a stat costs more than the last (the number on its button). Level 200 is not enough for every one, so choose.</p>
      <div class="hy-rows">${rows}</div>
      <div class="hy-foot"><button type="button" class="ghost tiny hy-reset" ${!spent || (!glass && (p.gold || 0) < gold) ? 'disabled' : ''} title="Every point back, to spend again. An Unwishing Glass does it for nothing; without one it costs gold, twice as much each time.">${glass ? `Reset · 1 Unwishing Glass (you have ${glass})` : `Reset · ${gold.toLocaleString()} gold`}</button></div>`;
    for (const b of body.querySelectorAll('[data-hy]')) b.addEventListener('click', () => { applyNow({ type: 'hyperSpend', stat: b.dataset.hy }); renderTalents(); });
    body.querySelector('.hy-reset').addEventListener('click', () => confirmModal({
      title: 'Reset your Hyper Stats?',
      html: `<p>Every point comes back to spend again${glass ? ', for one Unwishing Glass' : `, for <b>${gold.toLocaleString()} gold</b> (the next reset costs twice that)`}.</p>`,
      ok: 'Reset',
      onOk: () => { applyNow({ type: glass ? 'wishReset' : 'hyperReset' }); renderTalents(); },
    }));
  }
  /** (level 200) Hyper Stats moved to a pop-up (14 Dec): the old panel stays empty; an open pop-up keeps up with changes. */
  function renderWish() {
    $('wish-panel').classList.add('hidden');
    if (popOpen('hyper-pop')) fillHyper($('hyper-pop').querySelector('.mp-body'));
  }

  /** Rebirth (0.43): Starmarks, perks, and the choice to begin again. */
  let rebirthHeir = null; // (0.53) the slot kept as an Heirloom
  function renderRebirth() {
    const p = world.player;
    const panel = $('rebirth-panel');
    const rb = p.rebirth;
    const show = false; // (level 200) rebirth is gone: the panel never shows (its code stays until the conversion is live, then goes)
    void rb;
    panel.classList.toggle('hidden', !show);
    if (!show) return;
    const block = rebirthBlock(p);
    const marks = world.rebirthMarks(rebirthHeir);
    const acct = Math.round(Math.min(REBIRTH.acctExpMax, REBIRTH.acctExp * (p.acctRebirths || 0)) * 100);
    panel.innerHTML = `<h3>Rebirth${rb.n ? ` · reborn ${rb.n} time${rb.n === 1 ? '' : 's'}` : ''}</h3>
      <p class="setting-desc rb-lore">The star grants exactly what is asked. Ask it to begin again and you will wake in Haven as if for the first time. It does not forget you.</p>
      <p class="setting-desc"><span class="rb-marks">${rb.marks} Starmark${rb.marks === 1 ? '' : 's'}</span> to spend${rb.earned ? ` (${rb.earned} earned in all)` : ''}. Perks last for every life after this one, and two rebirths are enough to fill them all.${acct ? ` Every hero on this account gets +${acct}% EXP from your rebirths.` : ''}</p>`;
    for (const id of PERK_IDS) {
      const pk = PERKS[id];
      const r = perkRank(rb, id);
      const row = document.createElement('div');
      row.className = 'perk-row';
      row.innerHTML = `<span>${pk.name}</span><span class="v">${r ? pk.desc(r) : pk.each + ' a rank'}</span><span class="v">${r}/${pk.max}</span>`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost tiny';
      b.textContent = r >= pk.max ? 'Max' : `+ (${pk.cost})`;
      b.disabled = r >= pk.max || rb.marks < pk.cost;
      b.title = `${pk.each} a rank, for ${pk.cost} Starmark${pk.cost === 1 ? '' : 's'} (Shift + click: up to 10 ranks)`;
      b.addEventListener('click', (e) => {
        applyNow({ type: 'rebirthPerk', id, n: e.shiftKey ? 10 : 1 }); // (0.71.7)
        renderTalents();
      });
      row.appendChild(b);
      panel.appendChild(row);
    }
    // Echoes (0.53): one piece to keep as an Heirloom, and the Essence the rest turns into
    if (!block) {
      const heir = document.createElement('div');
      heir.className = 'perk-row heir-row';
      const sel = document.createElement('select');
      sel.innerHTML = `<option value="">No Heirloom</option>` + SLOTS.filter((s) => p.equipped[s] && !p.equipped[s].eternal).map((s) => `<option value="${s}"${rebirthHeir === s ? ' selected' : ''}>${esc(itemName(p.equipped[s]))}</option>`).join('');
      sel.addEventListener('change', () => {
        rebirthHeir = sel.value || null;
        renderTalents();
      });
      heir.innerHTML = '<span>Heirloom</span><span class="v">kept, back at level 1, grows with you</span>';
      heir.appendChild(sel);
      panel.appendChild(heir);
      // (0.58) Everything it gives, and what stays behind
      const pv = world.rebirthPreview(rebirthHeir);
      const gains = [`<li><b class="rb-marks">+${pv.marks} Starmarks</b> <span>for perks that last every life (${REBIRTH.base} for level ${REBIRTH.level}${pv.marksWish ? `, +${pv.marksWish} for your Wishborne levels` : ''}${pv.marksGear ? `, +${pv.marksGear} for what you give up` : ''})</span></li>`];
      gains.push(`<li><b>+${pv.essence} Echo Essence</b> <span>(${pv.essenceWorn} from what you wear${rebirthHeir ? ', the Heirloom aside' : ''}, ${pv.essenceBag} from ${pv.bagPieces} piece${pv.bagPieces === 1 ? '' : 's'} in your bag)${rb.essence ? `; you have ${rb.essence}` : ''}. Spend it on the gear screen to recall what the star remembers.</span></li>`);
      gains.push(`<li><b style="color:#ff8a4a">+${pv.ember} Ember</b> <span>(up to ${DEEP.emberMax}, by everything you give up: rarer pieces, +levels and stars are worth more), kept for good: ${pv.emberNow} now, ${pv.emberNow + pv.ember} after</span></li>`);
      if (pv.remembered) gains.push(`<li><b>${pv.remembered} piece${pv.remembered === 1 ? '' : 's'} remembered</b> <span>(the best you have worn in ${pv.remembered === 1 ? 'that slot' : 'those slots'}), to recall in later lives</span></li>`);
      if (SLOTS.some((s) => world.eternalAt(s))) gains.push(`<li><b>Every Eternal piece</b> <span>comes with you, worn where you wore it, back at level 1 (it grows with you; its own level and passives stay)</span></li>`); // (0.71)
      if (rebirthHeir && p.equipped[rebirthHeir]) gains.push(`<li><b>${esc(itemName(p.equipped[rebirthHeir]))}</b> <span>comes with you as your Heirloom, back at level 1</span></li>`);
      for (const g of [].concat(pv.glow || [])) if (GLOWS[g]) gains.push(`<li><b>${GLOWS[g].name}</b> <span>weapon glow</span></li>`); // (1.81) two at each of the first two
      if (pv.acctExp) gains.push(`<li><b>+${pv.acctExp}% EXP</b> <span>for every hero on this account</span></li>`);
      const L = pv.left;
      const lost = [L.fragments && `${L.fragments} Immortal Fragments`, L.dust && `${L.dust} Wishdust`, L.scrap && `${L.scrap.toLocaleString()} scrap`, L.keys && `${L.keys} Warden key${L.keys === 1 ? '' : 's'}`, L.sigils && `${L.sigils} Remnant Sigil${L.sigils === 1 ? '' : 's'}`].filter(Boolean);
      const box = document.createElement('div');
      box.className = 'rb-gains';
      box.innerHTML = `<div class="rb-gains-h">Begin again now and the star gives you</div><ul>${gains.join('')}</ul>` +
        (lost.length ? `<p class="rb-lose">Left behind (spend them first): ${lost.join(', ')}.</p>` : '') +
        (pv.gifts ? `<p class="rb-lose">${pv.gifts} gift${pv.gifts === 1 ? '' : 's'} from friends give${pv.gifts === 1 ? 's' : ''} the star nothing.</p>` : '');
      panel.appendChild(box);
    }
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'ghost rb-go' + (rebirthSure ? ' sure' : '');
    const why = block || (net && !net.server ? 'Leave the room first: a rebirth is made alone.' : null);
    go.disabled = !!why;
    go.textContent = why ? `Begin again: ${why}` : rebirthSure
      ? `Are you sure? Click again to begin again with ${marks} Starmarks`
      : `Begin again · +${marks} Starmarks${block ? '' : ` · +${world.rebirthEssence(rebirthHeir)} Essence · +${world.rebirthEmber(rebirthHeir)} Ember`}`;
    go.title = 'A fresh start for this hero: level 1 and a starter weapon (plus your Heirloom, if you keep one); your gear becomes Echo Essence, and the story, quests, talents and Wishborne levels begin again. Kept: Starmarks and perks, Echo Essence and the gear the star remembers, Ember, scrap, Wishdust and Warden keys, your Echo Ring start, Edric\'s Colours and weapon glows. Gold and shards are the account\'s and stay. Starmarks: 10 for level 100, plus 2 x the square root of your Wishborne levels, plus more the more you give up.';
    go.addEventListener('click', () => {
      if (!rebirthSure) {
        rebirthSure = true;
        renderTalents();
        clearTimeout(rebirthSureT);
        rebirthSureT = setTimeout(() => { if (rebirthSure) { rebirthSure = false; if (mode === 'talents') renderTalents(); } }, 6000); // and so do 6 seconds
        return;
      }
      rebirthSure = false;
      applyNow({ type: 'rebirth', heirloom: rebirthHeir });
    });
    panel.appendChild(go);
    if (!block) {
      const note = document.createElement('p');
      note.className = 'setting-desc';
      note.textContent = `Begin again: level 1, a starter weapon (and your Heirloom, if you keep one). Your gear, worn and in the bag, turns into Echo Essence; story, quests, talents and ${p.wish || 0} Wishborne levels all go. Kept: Starmarks and perks, Echo Essence and the gear the star remembers, Ember, scrap, Wishdust and Warden keys, your Echo Ring start, Edric's Colours, and your weapon glows (gold and shards belong to the account).`;
      panel.appendChild(note);
    }
  }

  /**
   * (14 Dec) Link Skills, in Mastery's place (sim/links.js): a pop-up from the skill window. Every subclass's link, those
   * the account's other heroes have opened first; a press slots one or takes it out (12 slots, MapleStory's).
   */
  function openLinks() {
    sfx.ui();
    miniPop('links-pop', 'Link Skills', (body) => fillLinks(body));
    if (CONFIG.SYSTEM_TUTORIALS) teach('links');
  }
  function fillLinks(body) {
    const av = world.linksAvail(), on = new Set(world.linkSlotted(av));
    const order = LINK_IDS.filter((id) => LINKS[id].cls !== world.cls).sort((a, b) => (av[b] || 0) - (av[a] || 0) || LINK_IDS.indexOf(a) - LINK_IDS.indexOf(b));
    const rows = order.map((id) => {
      const L = LINKS[id], lv = av[id] || 0, sub = SPECS[id] ? SPECS[id].name : id;
      const next = LINK_LEVELS[lv];
      const fx = lv ? `<span class="ln-lv">Lv. ${lv}</span> ${linkText(id, lv)}` : `${linkText(id, 1)} <small>at level 1</small>`;
      const why = lv ? (next ? `Level ${lv + 1} (${linkText(id, lv + 1)}) when a ${sub} of yours reaches ${next}` : 'At its top') : `Get a ${sub} of yours to level ${LINK_LEVELS[0]}`;
      return `<div class="ln-row${on.has(id) ? ' on' : ''}${lv ? '' : ' none'}" title="${esc(why)}"><span class="ln-name">${esc(L.name)}<small>${esc(sub)}</small></span><span class="ln-fx">${fx}</span><button type="button" class="ln-btn" data-link="${id}" ${lv ? '' : 'disabled'}>${on.has(id) ? 'Remove' : 'Link'}</button></div>`;
    }).join('');
    body.innerHTML = `<div class="ln-slots">Slots <b>${on.size}</b> / ${LINK_SLOTS}</div>
      <p class="st-help">Your other heroes lend their subclass's link: level 1 at level ${LINK_LEVELS[0]}, 2 at ${LINK_LEVELS[1]}, 3 at ${LINK_LEVELS[2]}. A subclass you have changed away from keeps the best level it reached.</p>
      <div class="ln-rows">${rows}</div>`;
    for (const b of body.querySelectorAll('[data-link]')) b.addEventListener('click', () => { applyNow({ type: 'linkSet', id: b.dataset.link, on: !on.has(b.dataset.link) }); sfx.ui(); fillLinks(body); renderTalents(); });
  }
  /**
   * (2.12.3) Job upgrades (sim/evolve.js): when a job brings a skill its new trick, say so: a banner with the skill and
   * the trick, and a line in the feed with what it does. Measured against what this hero had when its world was made.
   */
  function jobUpgradeNews() {
    if (!world || !world.jobUpgradesOn || !world.player) return;
    const now = world.jobUpgradesOn().concat(world.awakeningsOn ? world.awakeningsOn().map((A) => ({ slot: A.slot, id: 'aw', skill: A.skill, name: A.name })) : []), ids = new Set(now.map((u) => u.slot + ':' + u.id)); // (2.13.4) and the Awakenings a job brings
    if (upSeen.world !== world) { upSeen = { world, ids }; return; }
    const fresh = now.filter((u) => !upSeen.ids.has(u.slot + ':' + u.id));
    upSeen.ids = ids;
    if (!fresh.length) return;
    sfx.unlock();
    // (2.13.4) Ko Ko: "too much text on right after job advancement": one short line, the tricks by name; what each does
    // is in the skill's tooltip
    hud.feedText(`New tricks: ${fresh.map((f) => `${f.skill} · ${f.name}`).join(', ')} (see the skills' tooltips)`);
  }
  /** (14 Dec) Mastery's panel is gone (Link Skills took its place); an open Link Skills pop-up keeps up with changes. */
  function renderMastery() {
    $('mastery-panel').classList.add('hidden');
    if (popOpen('links-pop')) fillLinks($('links-pop').querySelector('.mp-body'));
  }
  /** (0.63) Mastery: every Primordial beaten on every class of the account, Animus, and the head start. (Not shown since 14 Dec.) */
  function renderMasteryOld() {
    const panel = $('mastery-panel');
    const p = world.player;
    const M = world.mastery ? world.mastery() : null;
    if (!M || !M.open || world.trial) return panel.classList.add('hidden');
    panel.classList.remove('hidden');
    const rows = MASTERY.classes.map((c) => {
      const got = new Set(M.by[c]);
      const pips = DEPTH_IDS.map((d) => `<span class="m-pip${got.has(d) ? ' on' : ''}" title="${esc(DEEP.depths[d].name)}: ${got.has(d) ? 'beaten' : 'not yet'} as a ${esc(CLASSES[c].name)}">${DEEP.depths[d].numeral}</span>`).join('');
      const tag = got.has(10) ? '<span class="m-tag">Mastered</span>' : '';
      return `<div class="m-row${c === world.cls ? ' me' : ''}"><span class="m-cls">${esc(CLASSES[c].name)}${c === world.cls ? ' (you)' : ''}</span><span class="m-pips">${pips}</span>${tag}</div>`;
    }).join('');
    const others = M.mastered.filter((c) => c !== world.cls).map((c) => CLASSES[c].name);
    panel.innerHTML = `<h3>Mastery · the other lives <small>${M.points} of 20</small></h3>
      <p class="setting-desc">Every Primordial beaten as each of your classes, on this account. Each one is a point of Mastery for every hero you play. It only counts when you meet its Depth's Ember yourself, or nobody beside you does.</p>
      ${rows}
      <div class="m-sum"><span><b>${Math.round(M.animus * 100)}%</b> Animus: ${M.animus >= 1 - 1e-6 ? 'nothing can Mind-Lock you' : `Mind-Lock cannot touch you where ${Math.round(M.animus * 100)}% or less is asked (Caelum I to IV ask 25, 50, 75 and 100%)`}</span>${M.mastered.length ? `<span><b>+${Math.round(world.masteryExp() * 100)}%</b> EXP for every hero (${M.mastered.length} mastered)</span>` : ''}${M.headStart ? `<span><b>+${M.headStart}</b> Ember from your other lives</span>` : ''}</div>
      ${borrowHtml(others)}`;
    // (0.70) borrowed skills: a press puts one on D or F (again takes it off)
    for (const b of panel.querySelectorAll('[data-borrow]')) {
      b.addEventListener('click', () => {
        const [slot, spec] = b.dataset.borrow.split(':');
        applyNow({ type: 'borrow', slot, spec: p.borrowed && p.borrowed[slot] === spec ? null : spec });
        setTimeout(() => { if (mode === 'talents') renderMastery(); }, 60);
      });
    }
  }
  /** (0.70) The borrowed-skill picker: every subclass of a mastered class, its skill, and D / F. */
  function borrowHtml(others) {
    const p = world.player;
    const may = world.borrowable ? world.borrowable() : [];
    if (!may.length) {
      return `<p class="setting-desc">Beat the Quiet with another class (it is then Mastered) and this ${esc(CLASSES[world.cls].name)} may borrow a skill from each of its two subclasses, as a mastery on <kbd>${esc(keyName(slotKey('d')))}</kbd> and <kbd>${esc(keyName(slotKey('f')))}</kbd>.</p>`;
    }
    const cards = may.map((spec) => {
      const k = BORROWED[world.cls][spec];
      const on = BORROW_SLOTS.filter((s) => p.borrowed && p.borrowed[s] === spec);
      const btns = BORROW_SLOTS.map((s) => `<button type="button" class="ghost b-key${on.includes(s) ? ' on' : ''}" data-borrow="${s}:${spec}" title="${on.includes(s) ? 'Take it off' : 'Put it on'} ${s.toUpperCase()}">${s.toUpperCase()}</button>`).join('');
      const oath = k.type === 'bloodoath' ? ` <i>${esc((OATH[p.spec] || OATH.none).text)}</i>` : '';
      return `<div class="b-card${on.length ? ' on' : ''}"><div class="b-top"><b>${esc(k.name)}</b><small>${esc(SPECS[spec].name)}${k.passive ? ' · passive' : ''}</small><span class="b-keys">${btns}</span></div><div class="b-desc"><div class="x-simple">${esc(shortDesc(k))}</div><div class="x-detail">${descBlocks(esc(k.desc))}</div>${oath}</div></div>`;
    }).join('');
    return `<h3 class="b-h">Masteries <small>${esc(keyName(slotKey('d')))} and ${esc(keyName(slotKey('f')))}: they cast themselves</small></h3>
      <p class="setting-desc">Mastered: ${others.map(esc).join(', ')}. Choose any two (both from one class if you like). Changing one outside town puts it on a 5 s cooldown.</p>
      <div class="b-list">${cards}</div>`;
  }
  // (1.74.28) Ko Ko: "a short and concise description of each class before picking is fine": one line each, how it plays
  const SPEC_SHORT = {
    berserker: 'Up close and reckless: the lower your health, the harder you hit.',
    bulwark: 'The wall: pulls enemies together, holds their eyes on you, guards the party.',
    samurai: 'Lightning draws: dash through foes from far off, cut, sheathe, and open every wound at once.',
    sharpshooter: 'One great shot at a time, from far away. Made for bosses.',
    windrunner: 'Always moving: roll, shoot, roll again. The faster you shoot, the harder you hit.',
    grovekeeper: 'Plants little spirit archers that fight for her, then grows into a Spirit of the Grove.',
    assassin: 'Slow, heavy blows that finish foes; every kill brings your skills straight back.',
    shadowdancer: 'Fights from two places: you and your thrown shadow. Best against one big enemy.',
    corsair: 'Cutlass, flintlock and dice: steady fighting, with lucky rolls that pay out big.',
    pyromancer: 'Sets the ground alight and keeps everything burning, then becomes the Phoenix.',
    frostbinder: 'Piles frost on enemies and shatters it; later, a sword of ice and a dance.',
    leymage: 'Draws a circle and fights from inside it: there every spell is faster and stronger.',
  };
  // (1.74.29) Ko Ko: "class descriptions need more readability, and an option to view detailed information, with simple
  // version as the default". Simple: the line above, and three plain facts. Details (the button, or Shift held, as on
  // every other card in the game): the story, the trait set out a part to a line, and the talents.
  // (1.74.31) Ko Ko: "i don't like devaluing tags like easy to play or not meaningful like patient ... have uniform stat
  // ratings like damage, defence, mobility, difficulty etc". Six ratings out of five, the same six on every card, in
  // halves. Damage is against one strong enemy (a boss), Area against crowds, Control is slowing, holding, pulling and
  // shielding others; more Difficulty stars, more to master.
  const RATING_KEYS = [['dmg', 'Damage'], ['area', 'Area'], ['def', 'Defence'], ['mob', 'Mobility'], ['ctl', 'Control'], ['diff', 'Difficulty']];
  const SPEC_RATINGS = MAIN_RATINGS; // (2.16.8) moved to ui/findmain.js (Find your main uses them too)

  let specFull = false; // (1.74.29) the details shown on every card
  /** (1.74.29) a long trait, a part to a line: it is written "... . Red Tempo: ... . Crimson Reach: ..." */
  const traitParts = (t) => String(t).split(/\.\s+(?=[A-Z][A-Za-z'’ -]{2,28}:\s)/).map((x, i, a) => `<p>${x}${i < a.length - 1 ? '.' : ''}</p>`).join('');
  let specArmed = null; // (1.16.3) the subclass picked, waiting for Confirm
  /**
   * (14 Dec) The three paths, chosen at the class's instructor (their talk panel's button opens this): the cards that were
   * on the skills page, in a pop-up of their own. Two steps, as before: pick a path, then Confirm.
   */
  /**
   * (2.16.8) Find your main. Ko Ko: "make sure every class feels unique to match player wants, so players can find a main
   * that is suited for them". Four questions, then the path that fits and the runner-up, each with its ratings, a button
   * to make that class (on the title page) and one to try it at level 60 in the Test Realm (ui/findmain.js).
   */
  let mainAns = [];
  function openFindMain() {
    mainAns = [];
    const box = miniPop('main-pop', 'Find your main', (b) => fillFindMain(b));
    if (!box.dataset.wired) {
      box.dataset.wired = '1';
      box.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('button'); if (!b || !box.contains(b)) return;
        const body = box.querySelector('.mp-body');
        if (b.dataset.fa !== undefined) { mainAns.push(Number(b.dataset.fa)); sfx.ui(); fillFindMain(body); }
        else if (b.dataset.fback !== undefined) { mainAns.pop(); sfx.ui(); fillFindMain(body); }
        else if (b.dataset.fagain !== undefined) { mainAns = []; sfx.ui(); fillFindMain(body); }
        else if (b.dataset.fmake) {
          const id = b.dataset.fmake;
          box.classList.add('hidden');
          makePick = id; sfx.classPick(SPECS[id].cls, specNth(id)); renderCharMake();
        } else if (b.dataset.ftry) {
          const id = b.dataset.ftry;
          box.classList.add('hidden');
          realmMake({ cls: SPECS[id].cls, spec: id, level: 60, gear: 'typical', story: true });
        }
      });
    }
  }
  function fillFindMain(b) {
    const N = MAIN_QUESTIONS.length, qi = mainAns.length;
    if (qi < N) {
      const Q = MAIN_QUESTIONS[qi];
      b.innerHTML = `<div class="fm"><div class="fm-dots" aria-label="Question ${qi + 1} of ${N}">${MAIN_QUESTIONS.map((_, i) => `<i class="${i < qi ? 'done' : i === qi ? 'now' : ''}"></i>`).join('')}</div>
        <h4 class="fm-q">${esc(Q.q)}</h4>
        <div class="fm-ans">${Q.a.map((a, i) => `<button type="button" data-fa="${i}">${esc(a.t)}</button>`).join('')}</div>
        ${qi ? '<button type="button" class="ghost tiny fm-back" data-fback>Back</button>' : '<p class="setting-desc">There are no wrong answers, and every class can be played by anyone. This only points you to a start.</p>'}</div>`;
      return;
    }
    const title = mode === 'charmake'; // (on the creation page: the match can be chosen there and then)
    const card = (id, label) => {
      const sp = SPECS[id], R = SPEC_RATINGS[id], c = CLASSES[sp.cls];
      const facts = RATING_KEYS.map(([k, l]) => `<div class="sr-row"><span>${l}</span><i class="sr-stars" style="--v:${R[k]}" role="img" aria-label="${l} ${R[k]} out of 5">★★★★★</i><b>${R[k]}</b></div>`).join('');
      return `<div class="fm-card${label ? '' : ' runner'}" style="--sc:${SPEC_ACCENT[id] || '#ffd870'}">
        <div class="fm-art"><img src="portraits/class/${id}.webp" alt="" draggable="false"></div>
        <div class="fm-info"><small>${label ? 'Your match' : 'Also worth a try'}</small><h4>${esc(sp.name)} <span>a ${esc(c.name)}'s path</span></h4>
        <p>${esc(SPEC_SHORT[id] || sp.blurb || '')}</p><div class="spec-rates">${facts}</div>
        <div class="fm-go">${title ? `<button type="button" class="${label ? 'primary' : 'ghost'}" data-fmake="${id}">Choose ${esc(sp.name)}</button>` : ''}<button type="button" class="${title || !label ? 'ghost' : 'primary'}" data-ftry="${id}">Try it at level 60</button></div></div></div>`;
    };
    const [m, r] = findMain(mainAns);
    b.innerHTML = `<div class="fm fm-done">${card(m, true)}${card(r, false)}
      <p class="setting-desc">Trying one makes a test hero in the Test Realm; your own heroes are not touched.</p>
      <button type="button" class="ghost tiny" data-fagain>Start over</button></div>`;
  }
  function openSpecPick() {
    const box = miniPop('spec-pop', 'Choose your path', (b) => fillSpecPick(b));
    if (!box.dataset.wired) {
      box.dataset.wired = '1';
      box.addEventListener('pointerdown', (e) => {
        const b = e.target.closest && e.target.closest('button[data-spec]');
        if (!b || b.disabled || e.button !== 0) return;
        e.preventDefault();
        const id = b.dataset.spec;
        if (specArmed === id) { specArmed = null; const ch = !!world.player.spec; applyNow({ type: ch ? 'changeSpec' : 'chooseSpec', id }); box.classList.add('hidden'); if (mode === 'talk') setMode('talents'); }
        else { specArmed = id; sfx.ui(); fillSpecPick(box.querySelector('.mp-body')); }
      });
    }
  }
  function fillSpecPick(body) {
    const p = world.player;
    body.innerHTML = '';
    const change = !!p.spec; // (14 Dec) a job change: the other two paths, for a Job Change Token
      const tog = document.createElement('div');
      tog.className = 'spec-toggle';
      tog.innerHTML = `<button type="button" class="ghost tiny" aria-pressed="${specFull}">${specFull ? 'Show less' : 'Show details'}</button><small>or hold <kbd>Shift</kbd></small>`;
      tog.querySelector('button').addEventListener('click', () => { specFull = !specFull; sfx.ui(); fillSpecPick(body); });
      body.appendChild(tog);
      const wrap = document.createElement('div');
      wrap.className = 'spec-pick' + (specFull ? ' full' : '');
      for (const id of specsFor(world.cls)) {
        if (id === p.spec) continue;
        const sp = SPECS[id];
        const card = document.createElement('div');
        card.className = 'spec-card';
        if (SPEC_ACCENT[id]) card.style.setProperty('--sc', SPEC_ACCENT[id]); // (1.85) each path its own colour: the frame, the name's glow, its ratings
        const trait = sp.perk ? `<div class="spec-trait"><div><b>Trait · ${sp.perk.name}</b> <small>from the start</small></div>${traitParts(sp.perk.desc)}</div>` : '';
        const R = SPEC_RATINGS[id];
        const facts = R ? RATING_KEYS.map(([k, label]) => `<div class="sr-row"><span>${label}</span><i class="sr-stars" style="--v:${R[k]}" role="img" aria-label="${label} ${R[k]} out of 5">★★★★★</i><b>${R[k]}</b></div>`).join('') : '';
        card.innerHTML = keyed(`<div class="spec-art"><img src="portraits/class/${id}.webp" alt="" draggable="false" style="object-position:${PORTRAIT_FOCUS_X[id] ?? 50}% ${PORTRAIT_FOCUS[id] ?? 8}%"></div><h3>${sp.name}</h3>${SPEC_SHORT[id] ? `<p class="spec-short">${esc(SPEC_SHORT[id])}</p>` : ''}${facts ? `<div class="spec-rates">${facts}</div>` : ''}<div class="x-detail spec-more"><p>${sp.blurb}</p>${trait}<h4>Talents</h4><ul>${sp.talents.map((t) => `<li><b>${t.name}</b>: ${t.desc(t.max)}</li>`).join('')}</ul></div>`); // (1.32) and its portrait
        // (1.16.3) two steps: pick a path (it lights up, a click), then Confirm (the subclass's own sound). Handled on
        // pointerdown, from the panel itself, so a refresh of the panel between press and release cannot eat it.
        const armed = specArmed === id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = armed ? 'primary spec-confirm' : 'primary';
        btn.dataset.spec = id;
        btn.dataset.sfx = 'none'; // (its sounds are its own: a click to pick, the subclass's on Confirm)
        btn.textContent = armed ? `Confirm: become ${/^[AEIOU]/.test(sp.name) ? 'an' : 'a'} ${sp.name}` : `Become ${/^[AEIOU]/.test(sp.name) ? 'an' : 'a'} ${sp.name}`;
        const first = world.mode === 'explore' && !world.trial && !p.job1; // (1.98) the jobs come in order
        btn.disabled = p.level < CONFIG.SPEC_LEVEL || world.specNeedsTrial() || first;
        if (change) { const tok = (p.misc && p.misc.jobToken) || 0; btn.disabled = tok < 1; btn.textContent = armed ? `Confirm: become ${/^[AEIOU]/.test(sp.name) ? 'an' : 'a'} ${sp.name} (1 Job Change Token)` : tok < 1 ? 'Needs a Job Change Token' : `Change to ${sp.name}`; }
        if (p.level >= CONFIG.SPEC_LEVEL && (world.specNeedsTrial() || first)) btn.textContent = first ? 'After your First Job' : "After your instructor's trial"; // (1.98)
        card.classList.toggle('armed', armed);
        card.appendChild(btn);
        wrap.appendChild(card);
      }
      body.appendChild(wrap);
  }
  $('tech-panel').addEventListener('click', (e) => { // (1.78) take a technique
    const b = e.target.closest && e.target.closest('button[data-tid]');
    if (!b || b.disabled) return;
    applyNow({ type: 'technique', tier: Number(b.dataset.ttier), id: b.dataset.tid });
    sfx.ui();
  });
  $('talents-body').addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('button[data-spec]');
    if (!b || b.disabled || e.button !== 0) return;
    e.preventDefault();
    const id = b.dataset.spec;
    if (specArmed === id) {
      specArmed = null;
      applyNow({ type: 'chooseSpec', id }); // its sound comes with the choice (the 'spec' event)
    } else {
      specArmed = id;
      sfx.ui();
      renderTalents();
    }
  });
  /** (1.78) Techniques (sim/technique.js): a point for every Nightmare rank cleared; one technique in each tier. */
  /** (1.82) your Wishkin's name, as given (or "Your Wishkin") */
  function bondName() { const B = world && world.player && world.player.bonds && world.player.bonds.kin; return B && B.n ? B.n : 'Your Wishkin'; }
  // (1.82) the stance chip beside your health: a click goes round its stances, as U does
  $('kin-chip').addEventListener('click', () => { if (world && world.player && world.player.wishkin) world.command({ type: 'kinStance', stance: 'next' }); });
  function renderTechniques() {
    const panel = $('tech-panel');
    if (!panel || !world) return;
    const p = world.player, pts = techPoints(p);
    // (1.79.1) Ko Ko: "techniques module should not be shown too early to avoid overloading the players at lv 20": it
    // shows from the first Nightmare rank cleared (the first point); until then the Goals page says how to earn one
    const shown = pts > 0 || (p.tech && Object.keys(p.tech).length > 0);
    panel.classList.toggle('hidden', !shown);
    if (!shown) { panel.innerHTML = ''; return; }
    const rows = TECH_TIERS.map((T, i) => {
      const open = pts >= i + 1;
      return `<div class="tech-row${open ? '' : ' locked'}"><span class="tech-tier">${i + 1}</span>${T.map((t) => {
        const on = p.tech && p.tech[i] === t.id;
        return `<button type="button" class="tech-pick${on ? ' on' : ''}" data-ttier="${i}" data-tid="${t.id}"${open ? '' : ' disabled'}><b>${esc(t.name)}</b><small>${esc(t.text)}</small></button>`;
      }).join('')}</div>`;
    }).join('');
    panel.innerHTML = `<h3>Techniques <small>${pts} point${pts === 1 ? '' : 's'}: one for every Nightmare rank you clear (each rank once). One technique in each tier; tier N opens at N points. Change them out of a fight, for nothing.</small></h3>`
      + `<p class="tech-parry">Every parry answers with a riposte (150% of your Q at whoever struck; 250% and a crit on a perfect one) and gives Momentum (+8% to your skills for each stack, up to 3, for 6 seconds; a perfect parry gives two).</p>`
      + rows;
  }
  /** (1.85) Each subclass's colour on its card (the same as its skills' and its form's light). */
  const SPEC_ACCENT = { berserker: '#ff5a46', bulwark: '#ffd870', sharpshooter: '#ffc23a', windrunner: '#9affd8', assassin: '#d080ff', shadowdancer: '#ff5a6a', pyromancer: '#ffa030', frostbinder: '#9fdcff', samurai: '#e8e8f4', grovekeeper: '#7ad860', leymage: '#a898ff', corsair: '#5ad8b0' };
  // (gear rework, stage 6) the door stone's two buttons; Esc puts the card away (the boss still waits: walk up to it for Normal)
  for (const b of document.querySelectorAll('#lair-pick button')) b.addEventListener('click', () => { applyNow({ type: 'lairPick', diff: b.dataset.diff }); $('lair-pick').classList.add('hidden'); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('lair-pick').classList.contains('hidden')) $('lair-pick').classList.add('hidden'); });
  // (2.16.0) the boss result card: Close, or Esc
  $('br-close').addEventListener('click', () => $('boss-result').classList.add('hidden'));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('boss-result').classList.contains('hidden')) { $('boss-result').classList.add('hidden'); e.stopPropagation(); e.preventDefault(); } }, true);
  /** (skills rework) the skill page's commands: run one (null: only a tab changed) and draw the window again */
  function skillSend(cmd) {
    if (cmd) applyNow(cmd);
    if (mode === 'talents') renderTalents();
  }
  /** (skills rework) the window's two views: the skill page, or the hero's stats and the rest (MapleStory keeps them apart) */
  let talentsView = 'skills';
  for (const b of document.querySelectorAll('#talents-views .sk-view')) b.addEventListener('click', () => { talentsView = b.dataset.view; sfx.ui(); renderTalents(); if (CONFIG.SYSTEM_TUTORIALS && talentsView === 'char' && document.querySelector('#ap-panel .sg-win')) teach('sigils'); });
  function renderTalents() {
    $('talents').dataset.view = talentsView;
    for (const b of document.querySelectorAll('#talents-views .sk-view')) { const on = b.dataset.view === talentsView; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    renderAp();
    renderWish();
    renderRebirth();
    renderMastery();
    renderTechniques(); // (1.78)
    { // (14 Dec) Techniques its own view, once there are any
      const has = !$('tech-panel').classList.contains('hidden');
      const tb = document.querySelector('#talents-views [data-view="tech"]');
      if (tb) tb.classList.toggle('hidden', !has);
      if (!has && talentsView === 'tech') { talentsView = 'skills'; $('talents').dataset.view = 'skills'; }
    }
    const p = world.player;
    const body = $('talents-body');
    const respec = $('btn-respec');
    body.innerHTML = '';
    respec.classList.add('hidden');
    const clsName = CLASSES[world.cls].name;
    if (!p.spec) {
      $('talents-title').textContent = 'Choose a subclass';
      $('talents-sub').textContent = p.level < CONFIG.SPEC_LEVEL
        ? `At level ${CONFIG.SPEC_LEVEL} your ${clsName}'s instructor, by the well in Haven, lets you choose one of three paths. You are level ${p.level}.`
        : world.mode === 'explore' && !world.trial && !p.job1 ? `Your ${clsName}'s instructor, by the well in Haven, has your First Job for you. Your path comes after it, chosen with them.`
        : world.specNeedsTrial() ? `Your ${clsName}'s instructor, by the well in Haven, sets a trial first: the Second Job. Pass it, and you choose your path with them.` // (1.98)
        : `Your ${clsName} is ready to specialise: talk to your instructor, by the well in Haven, to choose your path. You can change your mind later for gold.`;
      // (14 Dec) Ko Ko: "choosing subclass should only be allowed by talking to the job npc, freeing up the space in the
      // skills page": the paths are chosen at the class's instructor (openSpecPick); here, only where to go
      $('talents-title').textContent = `Skills · ${clsName}`;
      if (popOpen('spec-pop')) fillSpecPick($('spec-pop').querySelector('.mp-body'));
      renderSkillPage(world, body, { send: skillSend, tooltip, links: openLinks }); // (skills rework) the Class tab is there from the start
      return;
    }
    // (skills rework) the skill page: a tab for each advancement, every skill and passive levelled there (ui/skillpage.js)
    const sp = SPECS[p.spec];
    $('talents-title').textContent = `Skills · ${sp.name}`;
    $('talents-sub').textContent = sp.blurb;
    renderSkillPage(world, body, { send: skillSend, tooltip, links: openLinks });
    // (14 Dec) a different path is chosen at the instructor now, with a Job Change Token (jobChangeCard)
    const forget = `Forget this path and choose again · ${world.respecCost().toLocaleString()} gold`;
    if (respec.dataset.armed === '1') respec.dataset.label = forget; // (1.16.11) a redraw keeps it asking, not looking unasked
    else respec.textContent = forget;
    respec.disabled = p.gold < world.respecCost();
  }

  // ================================================================ multiplayer
  const mpMsg = (text, ok) => {
    const el = $('mp-msg');
    el.textContent = text;
    el.className = 'setting-desc ' + (ok === undefined ? '' : ok ? 'ok' : 'bad');
    if (ok === false && text && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); // (1.31.5) why it failed, where you are looking
  };
  function playerName() {
    const n = ($('mp-name').value || '').trim().slice(0, 16) || settings.name || 'Player';
    settings.name = n;
    storeSettings(settings);
    return n;
  }
  function updateRoomBadge() {
    // (0.54.8) the round trip: the friend's own, or the slowest friend's for the host
    let ping = 0, relay = false;
    if (net && net.role === 'client') {
      ping = net.netPing != null ? net.netPing : net.ping || 0; // (1.9.23) the network's own, when the probe is up
      relay = !!net.relay;
    }
    else if (net) for (const f of net.room.friends.values()) ping = Math.max(ping, f.rtt || 0);
    const players = net && net.server ? (net.roster ? net.roster.players.length : 1) : net && net.role === 'host' ? world.heroes.length : world.allies().length + 1;
    hud.setRoom(net ? { code: net.code, players, host: net.role === 'host', server: !!net.server, alone: !!net.alone, ping: Math.round(ping), relay } : null);
    $('playtest-pill').classList.toggle('hidden', !(net && net.server && net.playtest)); // (1.86) on a playtest server: Send feedback
  }
  // (15 Dec) Ko Ko: "players may feel a little confused after this sudden pop up after naming their wishkin, could you
  // guide them a little." As MapleStory: you sign in first, then choose or make a character, and the game takes you in.
  // From the title, this window is the sign-in step before the characters (toChars); it comes up on its own only when
  // joining could not go ahead, and then a line at the top (lead) says why it is there.
  let mpToChars = false;
  function openMp(opts = {}) {
    if ($('acct').previousElementSibling !== $('js-acct')) $('js-acct').after($('acct')); // (2.3) back from the login page
    mpToChars = !!opts.toChars;
    $('mp-lead').innerHTML = opts.lead || '';
    $('mp-lead').classList.toggle('hidden', !opts.lead);
    $('btn-server').textContent = mpToChars ? 'Continue to your characters' : 'Join Haven';
    // a character has its own fixed name now: the name step only for a hero from before
    const noName = mpToChars || !!(world && world.player && world.player.charName);
    $('js-name').classList.toggle('hidden', noName);
    $('mp-name').classList.toggle('hidden', noName);
    $('mp').classList.remove('rooms-only'); // (1.9.41) the Play online page (Private room makes it its own, after this)
    $('mp-eyebrow').textContent = 'Online';
    $('mp-title').textContent = 'Play online';
    if (!settings.name) settings.name = 'Player ' + Math.floor(100 + Math.random() * 900);
    $('mp-name').value = settings.name;
    // (1.9.23) the passcode step says where to get one, or that it's already done
    $('mp-pass-desc').textContent = settings.serverPass ? 'Saved on this computer. Type here only to change it.' : 'Ask whoever invited you. An invite link fills it in for you.';
    $('mp-pass').placeholder = settings.serverPass ? 'Passcode saved' : 'Passcode';
    $('js-pass').classList.toggle('done', !!settings.serverPass);
    mpMsg('');
    setMode('mp');
    refreshAccount();
    if (mpHealth) mpHealth();
  }
  let mpHealth = null; // (1.9.23) the server list's "N of 24 online", checked once (set below)

  // (2.3) Private rooms are gone (Ko Ko: "you can remove private rooms, i don't see much potential for them either")

  /** Host: after every step, queue events for each friend; send snapshots 20 times a second and saves every few seconds. */
  function hostTick() {
    if (!net || net.role !== 'host') return;
    net.tick++;
    const events = world.events;
    for (const [pid, f] of net.room.friends) {
      if (!f.pending) f.pending = [];
      for (const ev of events) if (eventFor(ev, pid) && ev.type !== 'mapChange') f.pending.push(ev);
    }
    if (net.tick % 3 === 0) {
      for (const [pid, f] of net.room.friends) {
        // (0.54.8) A connection that is not keeping up gets no new update until it has caught up:
        // otherwise updates pile up in the send queue and everything that friend sees (and does)
        // falls further and further behind. The changes carry over, so nothing is lost.
        if (net.room.congested(pid)) {
          if (f.pending && f.pending.length > 400) f.pending.splice(0, f.pending.length - 400);
          continue;
        }
        const snap = makeSnapshot(world, pid, f.memo);
        if (!snap) continue;
        snap.ev = compactEvents(f.pending || []);
        f.pending = [];
        net.room.sendTo(pid, snap);
      }
    }
    if (net.tick % 300 === 0) {
      // every five seconds, only when something in it changed (0.54.8), and not into a backed-up connection
      for (const [pid, f] of net.room.friends) {
        const h = world.heroByPid(pid);
        if (!h || net.room.congested(pid)) continue;
        const sv = world.as(h, () => world.toSave());
        const gold = h === world.cur ? world.player.gold : h.player.gold;
        const key = JSON.stringify(sv) + gold + ':' + h.player.tickets;
        if (f.savedKey === key) continue;
        f.savedKey = key;
        net.room.sendTo(pid, { t: 'save', save: sv, gold, tickets: h.player.tickets });
      }
      persist();
    }
    if (net.tick % 120 === 0) updateRoomBadge();
  }


  // (0.55) The server world: an always-on place on the game server, joined with its passcode.
  const DEFAULT_SERVER = (() => {
    try {
      const q = new URLSearchParams(location.search).get('server');
      if (q) return q;
    } catch (err) {
      /* no address bar */
    }
    return typeof __GAME_SERVER__ !== 'undefined' && __GAME_SERVER__ ? __GAME_SERVER__ : 'wss://play.stunnedgames.net';
  })();
  // (2.18.0) A public server world asks for no passcode (its /health says `public`): asked once per address and kept
  // for the visit, so every way in (Join Haven, Play alone, straight from the character page) agrees.
  const publicSeen = new Map();
  async function isPublic(url) {
    if (!publicSeen.has(url)) { const h = await serverHealth(url, 2500); if (!h) return false; publicSeen.set(url, !!h.public); }
    return publicSeen.get(url);
  }
  function showPassStep(on) {
    for (const id of ['js-pass', 'mp-pass-desc']) $(id).classList.toggle('pub-hide', !on);
    const row = $('mp-pass').closest('.transfer-row'); if (row) row.classList.toggle('pub-hide', !on);
    $('login-pass-row').classList.toggle('pub-hide', !on); // (2.18.2) and on the Log in card
  }
  // (2.18.2) Ko Ko, 22 December 2026: "it's weird that the random players will need the server password to play".
  // 2.18.0's switch took the passcode off the online window, but the Log in card on the title screen, Play online, and
  // coming back after an update still stopped anyone without one. Every such check asks this now: a passcode saved, or
  // a server that asks for none. The server's own answer is fetched as the page starts.
  const serverNow = () => settings.serverUrl || DEFAULT_SERVER;
  const passOrPublic = (url = serverNow()) => !!(settings.serverPass || '').trim() || publicSeen.get(url) === true;
  isPublic(serverNow()).then((pub) => { if (pub) showPassStep(false); });
  async function joinServer() {
    const url = $('mp-server').value.trim() || DEFAULT_SERVER;
    const pass = ($('mp-pass').value || settings.serverPass || '').trim();
    $('mp-pass').value = ''; // (1.5.15) never left filled in (Chrome's save-password offer)
    const pub = !pass && (await isPublic(url)); // (2.18.0)
    if (!pass && !pub) {
      mpMsg('Type the passcode: ask whoever invited you.', false);
      $('mp-pass').focus();
      return;
    }
    if (mpToChars && acct.cfg && !acct.info) { mpMsg('Sign in first: your characters are kept with your account.', false); return; }
    settings.serverUrl = url === DEFAULT_SERVER ? undefined : url;
    if (pass) settings.serverPass = pass;
    storeSettings(settings);
    if (mpToChars) { mpToChars = false; onlineGo = () => goOnline(false, url); return openChars('online'); } // (15 Dec) the characters next
    mpMsg('Joining the server world...');
    return joinWith(new ServerRoom({ onMessage: onNetMessage, onClose: (why, code) => serverDropped(why, code) }), url, null, $('btn-server'), { pass, ...(settings.channel ? { channel: settings.channel } : {}) }); // (2.3) in the channel chosen
  }

  /** (1.12.10) This browser's own id (random, made once): how a server's party knows a guest again after a class change. */
  function browserWho() {
    try {
      let id = localStorage.getItem('afterwish-who');
      if (!id) {
        id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
        localStorage.setItem('afterwish-who', id);
      }
      return id;
    } catch {
      return '';
    }
  }

  async function joinWith(room, target, code, button, extra = {}) {
    const name = (world && world.player && world.player.charName) || (settings.made && settings.made.key === charKey() && settings.made.name) || playerName(); // (15 Dec) a character's own fixed name
    button.disabled = true;
    let welcome;
    try {
      const session = room.server ? Online.sessionFor(Online.baseOf(target)) : ''; // (0.57) an online character, if signed in
      if (LIVE_SITE && (!room.server || !session)) throw Error('Sign in to play online.');
      hud.myName = name; // (1.12.10) your own name tag (the server may add a number: the roster says)
      welcome = await room.join(target, { name, who: browserWho(), /* (1.12.10) so a party knows you again */ save: save && Object.assign({}, save, { acctLives: browserLives(), acctFellows: browserFellows(), lacunaEcho: lacunaEchoNow() || save.lacunaEcho || null }), /* (1.5) the other world's strength, here too */ cls: settings.cls, char: charKey(), /* (15 Dec) the character */ ...(settings.made && settings.made.key === charKey() ? { made: { name: settings.made.name, appearance: settings.made.appearance } } : {}), /* (15 Dec) one just made, the first time online */ parry: settings.parryPreset, autoAttack: settings.autoAttack !== false, gold: account.gold, tickets: account.tickets, keep: account.keep || null, shop: account.shop || null, stash: account.stash || null, acctRebirths: account.rebirths || 0, signs: account.signs, ...(session ? { session } : {}), ...extra });
    } catch (err) {
      button.disabled = false;
      mpMsg(err.message, false);
      // (0.57.8) This page is older than the server: load the newest and join by yourself.
      if (room.server && !rejoining && /different versions/.test(err.message)) {
        mpMsg('A new version of the game is out. Loading it, then joining you...', true);
        setTimeout(() => reloadToRejoin(target, !!extra.alone, Date.now(), 0), 1200);
      }
      return false;
    }
    button.disabled = false;
    if (welcome.server) code = welcome.code;
    // This browser's world becomes a picture of the host's: it never steps, and commands go to the host.
    world = makeWorld({ save, mode: 'explore' });
    // Every command says which moment of the host's world this screen was showing (0.41.1), so the
    // host can judge a parry by what this player saw; moving and parrying also answer here at once.
    world.command = (cmd) => {
      const c = Object.assign({}, cmd, { seen: shownTick() });
      predictLocally(c);
      room.send({ t: 'cmd', cmd: c });
    };
    world.runCommands = () => {};
    world.step = () => {};
    world.cur.name = name;
    world.alliesList = [];
    net = { role: 'client', room, pid: welcome.pid, code, server: !!welcome.server, online: !!welcome.online, alone: !!welcome.alone, playtest: !!welcome.playtest, channel: welcome.channel || 0, channels: welcome.channels || 0, base: Online.baseOf(target), url: target, pass: extra.pass, roster: null, snapAt: performance.now(), snapGap: 50, queue: [], nextAt: 0, lastTick: null, gapTicks: 3, intent: null, lagEst: 0.2, jitter: 0, ping: 0, dry: true };
    if (welcome.playtest) setTimeout(() => hud.feedText('Welcome to the playtest. The Playtester title is yours to wear (Emotes, then Titles). Send feedback is at the top left.'), 4000); // (1.86)
    if (welcome.server && typeof target === 'string' && /^wss?:/.test(target)) {
      // (1.9.23) the ping as League shows it: the network alone, measured off the page (net/probe.js)
      const mine = net;
      mine.stopProbe = startProbe(target, (r) => {
        if (net !== mine) return;
        mine.netPing = r ? r.ping : null;
        mine.netJitter = r ? r.jitter : null;
        updateRoomBadge();
      });
    }
    if (welcome.server && welcome.online) {
      // (0.60) the Weekly Echo: this browser's board name, so the server can reward this online character
      const me = trialApi.identity();
      if (me && me.token) room.send({ t: 'weekly', token: me.token });
    }
    renderer.setMap(world.map);
    resetViews();
    sfx.unlock();
    // (16 Dec) Ko Ko: "after i log in (selected a channel) i would see a small frame of haven before the loading screen
    // pop": the loading screen is raised here, before play is shown, not by the next frame's check (which let one frame
    // of the world through). A map this visit has already loaded is shown at once, as everywhere else.
    if (!quickArrival(world.map)) { const here = world.map; arrive(here.name, { min: 600, max: 15000 }).then(() => { if (world.map === here) warmMaps.add(here.id); }); }
    setMode('play');
    updateRoomBadge();
    if (settings.openingGrant) { // (1.73) what the opening gave, given by the server to this hero (once; a hero past its start is let be)
      world.command({ type: 'opening', name: settings.openingGrant.name || '' });
      delete settings.openingGrant;
      storeSettings(settings);
      hud.hint('Right-click Elder Wren (the ! over her head) for your first quest. The glowing trail shows the way.', 12);
    }
    if (welcome.alone) hud.banner('Playing alone', `Your online ${CLASSES[settings.cls].name}, a Haven of your own`);
    else if (welcome.server && welcome.channel) hud.banner(`${worldName || welcome.code || 'Haven'} · Channel ${welcome.channel}`, `Welcome, ${(world.player && world.player.charName) || CLASSES[settings.cls].name}.`); // (2.3)
    else hud.banner(welcome.server ? 'The server world' : `Room ${code}`, welcome.server ? `Joined as ${CLASSES[settings.cls].name}${welcome.online ? ' · your online character' : ''}` : 'Joined the party');
    return true;
  }

  /**
   * (0.56.4) Leaving the server world politely: ask for this hero's latest save and wait for it (up to
   * 2 s), so nothing from the last few seconds is lost. The server sends it, then lets the hero go.
   */
  function finalSave(was) {
    return new Promise((resolve) => {
      if (!was || !was.server) return resolve(false);
      was.onSave = () => resolve(true);
      was.room.send({ t: 'bye' });
      setTimeout(() => resolve(false), 2000);
    });
  }

  let switching = false;
  /** (0.56.4) On the server world: save this hero, then rejoin the same server as another class. */
  async function switchServerClass(cls) {
    if (!net || !net.server || switching || cls === settings.cls || !CLASSES[cls]) return;
    switching = true;
    const was = net;
    setMode('play');
    hud.banner(`Becoming your ${CLASSES[cls].name}`, 'Saving this hero, then rejoining the server world');
    await finalSave(was);
    net = null;
    if (was.stopProbe) was.stopProbe(); // (1.9.23)
    was.room.close();
    hud.setRoom(null);
    closePlayers();
    closeChat();
    settings.cls = cls;
    storeSettings(settings);
    save = loadSave(cls);
    world = makeWorld({ save });
    resetViews();
    const ok = await joinWith(new ServerRoom({ onMessage: onNetMessage, onClose: (why, code) => serverDropped(why, code) }), was.url, null, $('btn-server'), { pass: was.pass, ...(was.alone ? { alone: true } : {}), ...(net && net.channel ? { channel: net.channel } : settings.channel ? { channel: settings.channel } : {}) });
    switching = false;
    if (!ok) {
      const why = $('mp-msg').textContent;
      openMp();
      mpMsg(`Your ${CLASSES[cls].name} could not rejoin: ${why} Your progress is saved.`, false);
    }
  }
  /** (1.64) The pause menu: who you are playing, and a line under each row saying what is there now. */
  function pauseShopLine(S) { return S.tokens ? `${S.tokens.toLocaleString()} Wish Token${S.tokens === 1 ? '' : 's'} to spend` : 'Looks for your whole account'; }
  function renderPause() {
    const p = world.player, cls = settings.cls, id = (p && p.spec) || cls;
    const art = $('pause-hero-art'), src = `portraits/class/large/${id}.webp`;
    if (art.getAttribute('src') !== src) art.src = src;
    art.style.objectPosition = `${PORTRAIT_FOCUS_X[id] ?? 50}% ${PORTRAIT_FOCUS[id] ?? 8}%`;
    $('pause-hero-name').textContent = settings.name || CLASSES[cls].name;
    $('pause-hero-line').textContent = `Level ${shownLevel(p)} ${p.spec && SPECS[p.spec] ? SPECS[p.spec].name : CLASSES[cls].name}`;
    $('pause-hero-where').textContent = world.map && world.map.name ? `In ${world.map.name}${net && net.server ? ', on the server world' : net ? ", in a friend's room" : ''}` : '';
    // a menu over a world that is still running is not a pause: say so
    const live = !!net;
    $('pause-title').textContent = live ? 'Menu' : 'Paused';
    $('pause-live').classList.toggle('hidden', !live);
    $('btn-shop-tokens').textContent = pauseShopLine(shopState());
    const WS = world.wyrmState ? world.wyrmState(p) : null;
    { const el = $('btn-fishbook-n'); if (el) { const n = Object.keys((p.fish && p.fish.caught) || {}).length; el.textContent = `${n} of ${FISHES.length} kinds caught`; } } // (1.66)
    $('btn-roost-n').textContent = WS ? `${WS.caught.length} of ${WYRMS.length} wyrms caught${p.spec === 'sharpshooter' ? '' : ' (the Sharpshooter flies them)'}` : "The Sharpshooter's wyrms";
    { // (1.74) the row opens this subclass's own collection (the Roost only for a Sharpshooter)
      const B = troveButton(world), row = $('btn-roost'), title = row && row.querySelector('b');
      if (B && title) { title.textContent = B.name; $('btn-roost-n').textContent = `${B.line}${B.sub ? ` · ${B.sub}` : ''}`; }
      else if (title) { title.textContent = 'Collections'; $('btn-roost-n').textContent = 'Each subclass collects its own: choose one at level ' + CONFIG.SPEC_LEVEL; }
    }
  }
  function renderSwitch() {
    const box = $('pause-switch');
    // (15 Dec) Ko Ko: "play as another class section is not needed in the esc menu": a character is chosen on the select
    // screen (log out to it), as in MapleStory
    const show = false;
    box.classList.toggle('hidden', !show);
    if (!show) return;
    const row = $('switch-classes');
    row.innerHTML = '';
    for (const c of CLASS_IDS) {
      const b = document.createElement('button');
      b.type = 'button';
      const sv = c === settings.cls ? null : net.online ? Online.cachedChars(net.base)[c] : loadSave(c);
      // (1.64) a face, the class, and one line: playing now, its level, or a new hero
      b.className = 'pause-class';
      const face = c === settings.cls ? world.player.spec || c : (sv && sv.spec) || c;
      b.innerHTML = `<img src="portraits/class/${face}.webp" alt="" draggable="false"><b>${esc(CLASSES[c].name)}</b><small>${c === settings.cls ? 'Playing now' : sv ? `Level ${shownLevel(sv)}` : 'New hero'}</small>`;
      b.disabled = c === settings.cls || switching;
      b.setAttribute('aria-pressed', c === settings.cls ? 'true' : 'false');
      b.addEventListener('click', () => switchServerClass(c));
      row.appendChild(b);
    }
  }

  /** Hosting: the world keeps running for everyone, even while this player is in a menu. */
  function hostAdvance(dt) {
    acc += dt;
    let steps = 0;
    while (acc >= CONFIG.TICK && steps < 15) {
      world.step(CONFIG.TICK);
      acc -= CONFIG.TICK;
      steps++;
      hostTick();
      drainEvents();
    }
    if (steps >= 15) acc = 0;
    freeze = 0;
  }
  // Browsers stop drawing a hidden tab, which would freeze the game for the whole party
  // if the host switched windows. While hidden, a timer keeps the world running instead.
  setInterval(() => {
    if (!net || net.role !== 'host' || !document.hidden || mode === 'title' || mode === 'mp') return;
    const now = performance.now();
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    hostAdvance(dt);
  }, 50);

  function onNetMessage(msg) {
    const tNet = performance.now();
    try { return onNetMessage1(msg); } finally { hitch.net += performance.now() - tNet; hitch.netN++; }
  }
  function onNetMessage1(msg) {
    if (msg.t === 'signedOut') return signedOutElsewhere(net?.url ? Online.baseOf(net.url) : acct.base, true);
    if (msg.t === 'auction') { auctionAnswer(msg); return; } // (2.5.3) the Auction House
    if (msg.t === 'expedition') { expedAnswer(msg); return; } // (2.6.1) Expeditions
    if (msg.t === 'renamed' || msg.t === 'renameNo') { // (15 Dec) the Registrar's answer
      renameMsg = msg.t === 'renameNo' ? msg.reason || 'That did not work.' : '';
      if (msg.t === 'renamed') { if (world && world.player) { world.player.charName = msg.name; world.player.renameTok = 0; } hud.banner(msg.name, 'Your name is in the rolls'); sfx.levelUp(); }
      if (mode === 'talk' && talkTo === 'registrar') renderTalk();
      return;
    }
    if (msg.t === 'channelIs') { if (net) net.channel = msg.ch; hud.banner(`Channel ${msg.ch}`, worldName || 'Haven'); return; } // (2.3) Change Channel
    if (msg.t === 'echoes') {
      // (1.87) who walks this map in another channel or tier: drawn faint
      net.echoes = msg.list || [];
      renderer.echoList = net.echoes;
      renderer.echoMap = msg.map || '';
      return;
    }
    if (msg.t === 'worldEvent') return void eventCall(msg); // (1.87) a wild dragon or a Breach on a road you could walk
    if (msg.t === 'feedbackTicket') { if (fbTicketWait) { const r = fbTicketWait; fbTicketWait = null; r(msg); } return; } // (1.103) a ticket to send files by
    if (msg.t === 'feedback') { // (1.86) the server's answer to the Feedback button
      if (msg.ok) {
        hud.feedText('Feedback sent. Thank you: every one is read.');
        if (fbState && fbState.missed) hud.feedText(fbState.missed); // (1.103) the words went; a file did not
        if (fbState) for (const f of fbState.files || []) URL.revokeObjectURL(f.url);
        fbState = null;
        closeConfirm();
      }
      else feedbackSay(msg.why || 'That did not send. Try again in a moment.');
      return;
    }
    if (msg.t === 'weekly') {
      if (msg.error) hud.feedText(msg.error);
      else if (msg.title && !msg.weeks) hud.feedText(`Your Weekly Echo title: ${msg.title}`);
      return;
    }
    if (!net || net.role !== 'client') return;
    if (msg.t === 'snap') {
      // Updates can arrive in bunches (the host's frame ran long, or the network hiccuped).
      // They wait here and are played back at the pace the host made them (see playSnapshots).
      if (!receiveSnapshot(world, msg)) {
        // One went missing (say, while joining): ask the host to start over with a full update.
        if (!net.resyncAt || performance.now() - net.resyncAt > 1000) {
          net.resyncAt = performance.now();
          net.room.send({ t: 'resync' });
        }
        return;
      }
      net.resyncAt = 0;
      // (0.54.8) how unevenly updates arrive: the playback stays that far behind, so it never runs dry
      const now = performance.now();
      if (net.arriveAt) {
        const late = Math.abs(now - net.arriveAt - (msg.tick != null && net.arriveTick != null ? (msg.tick - net.arriveTick) * CONFIG.TICK * 1000 : 50));
        net.jitter = net.jitter * 0.9 + Math.min(400, late) * 0.1;
      }
      net.arriveAt = now;
      net.arriveTick = msg.tick;
      net.queue.push(msg);
    } else if (msg.t === 'save') {
      net.lastSave = msg.save; // (0.59) e.g. how far this hero has reached in the Echo Ring
      if (msg.online) {
        // (0.57) an online character: the server keeps it; this browser's own characters stay as they were
        Online.cacheChar(net.base, (world.player && world.player.charKey) || world.cls, msg.save); // (15 Dec) under its character's key
        if (settings.made && msg.save && msg.save.key === settings.made.key) { delete settings.made; storeSettings(settings); } // (15 Dec) made on the server now
      } else {
        save = msg.save;
        storeSave(save, (world.player && world.player.charKey) || world.cls);
        account.gold = msg.gold;
        account.tickets = msg.tickets;
        if (msg.keep) account.keep = msg.keep; // (0.80)
        if (msg.shop) account.shop = cleanShop(msg.shop); // (1.46)
        if (msg.stash) account.stash = cleanStash(msg.stash); // (gear rework, stage 4)
        storeAccount(account);
      }
      if (net.onSave) {
        const done = net.onSave;
        net.onSave = null;
        done();
      }
    } else if (msg.t === 'chat') {
      if (msg.from && mutedNames.has(msg.from)) return; // (2.18.0) someone you muted (the player list): you do not see them
      chatLine(msg.from ? `${msg.from}: ${msg.text}` : msg.text, !msg.from);
    } else if (msg.t === 'announce') {
      // (0.73.1) for the whole server: an Eternal found
      chatLine(`✧ ${msg.text}`, true);
      hud.banner('✧ Server', msg.text);
      sfx.eternal();
    } else if (msg.t === 'inspect') {
      showInspect(msg); // (0.62)
    } else if (msg.t === 'ladder') {
      rankings.got(msg); // (2.20.0) a page of the Rankings
    } else if (msg.t === 'boardPage') {
      net.boardPage = msg; // (level 200) a page of the Nightmare Board, shown if the board is open
      if ($('talk-name').textContent === 'The Nightmare Board') renderNightmareBoard();
    } else if (msg.t === 'roster') {
      hud.myName = ((msg.players || []).find((pl) => pl.pid === net.pid) || {}).name || hud.myName; // (1.12.10) your own name tag
      net.roster = msg;
      net.champs = new Map((msg.players || []).filter((pl) => pl.champ > 0).map((pl) => [pl.pid, pl.champ])); // (1.9.35)
      // (1.21) everyone's rank; yours is remembered for playing alone, and a new one is celebrated
      net.ranks = new Map((msg.players || []).filter((pl) => pl.rank).map((pl) => [pl.pid, pl.rank]));
      net.trails = new Map((msg.players || []).filter((pl) => pl.trail).map((pl) => [pl.pid, pl.trail]));
      net.lfg = new Map((msg.players || []).filter((pl) => pl.lfg && pl.pid !== net.pid).map((pl) => [pl.pid, pl.lfg])); // (1.87) over their heads
      const mineR = net.ranks.get(net.pid);
      if (mineR) noteMyRank(mineR);
      updateRoomBadge();
      if (talkTo === 'nightmares' && mode === 'talk') renderTalk();
      if (playersOpen) renderPlayers();
    } else if (msg.t === 'invite') {
      sfx.ui();
      chatLine(`${msg.name} invites you to their party (O: Players).`, true);
      inviteCard(msg); // (1.87) answered where you are, without opening the list
    } else if (msg.t === 'pong') {
      const rtt = performance.now() - msg.at;
      net.ping = net.ping ? net.ping * 0.6 + rtt * 0.4 : rtt;
      updateRoomBadge();
    } else if (msg.t === 'closed') leaveRoom('The host closed the room.');
  }

  // (0.54.8) Friend: measure the round trip every two seconds (shown in the room badge), and whether
  // the connection goes straight between the two browsers or through a relay server.
  setInterval(() => {
    if (!net || net.role !== 'client') return;
    net.room.send({ t: 'ping', at: performance.now(), rtt: Math.round(net.ping || 0) });
    const pc = net.room.conn && net.room.conn.peerConnection;
    if (pc && pc.getStats && !net.relayChecked) {
      net.relayChecked = true;
      pc.getStats().then((stats) => {
        let pair = null;
        stats.forEach((s) => { if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s; });
        const local = pair && stats.get(pair.localCandidateId), remote = pair && stats.get(pair.remoteCandidateId);
        if (net) net.relay = !!((local && local.candidateType === 'relay') || (remote && remote.candidateType === 'relay'));
        updateRoomBadge();
      }).catch(() => {});
    }
  }, 2000);

  /** Friend side: play queued host updates back at an even pace, a little behind, so movement glides. */
  function playSnapshots(now) {
    const q = net.queue;
    // (0.54.8) keep a small cushion of updates in hand, sized to how unevenly they arrive; after
    // running dry, wait for it to refill rather than start and stop with every arrival
    // (0.55.1) sized in time: about twice the jitter, so 60 updates a second from a nearby server
    // keep one in hand (~17 ms), and 20 a second from a host across the city keep one or two
    const snapMs = Math.max(16, (net.gapTicks || 3) * CONFIG.TICK * 1000);
    const cushion = Math.max(1, Math.min(8, Math.ceil(Math.min(150, 8 + (net.jitter || 0) * 2) / snapMs)));
    net.cushion = cushion;
    if (!q.length) net.dry = true;
    if (net.dry && q.length < cushion) return;
    net.dry = false;
    if (!q.length || now < net.nextAt) return;
    // Running far behind (a long hitch): skip ahead, keeping the events of the skipped updates.
    while (q.length > cushion + 2) {
      const old = q.shift();
      for (const ev of old.ev || []) world.events.push(ev);
      if (old.heavy) q[0].heavy = { ...old.heavy, ...(q[0].heavy || {}) }; // heavy parts come one by one: keep every one
      if (old.map !== q[0].map) {
        q.unshift(old);
        break;
      }
    }
    const msg = q.shift();
    const alpha = Math.min(1, (now - net.snapAt) / net.snapGap);
    const gapTicks = net.lastTick == null || msg.tick == null ? 3 : Math.max(1, msg.tick - net.lastTick);
    net.lastTick = msg.tick;
    net.gapTicks = gapTicks;
    // Around the cushion, play at the host's pace; a little faster above it, a little slower below.
    const pace = q.length > cushion + 1 ? 0.8 : q.length > cushion ? 0.92 : q.length < cushion ? 1.1 : 1;
    // (0.54.11) Each glide lasts exactly until the next update is due, and keeps the beat it was due
    // on, not the frame that happened to notice it: before, a glide ended a frame early and the
    // picture stood still for one frame in four (the jerky movement).
    net.snapGap = Math.max(16, Math.min(250, gapTicks * CONFIG.TICK * 1000)) * pace;
    const due = net.nextAt && now - net.nextAt < 100 ? net.nextAt : now;
    net.snapAt = due;
    net.nextAt = due + net.snapGap;
    const allies = world.alliesList ? world.alliesList.length : 0;
    if (applySnapshot(world, msg, alpha)) world.events.push({ type: 'mapChange', id: world.map ? world.map.id : 'ring', name: world.map ? world.map.name : 'The Echo Ring', from: null, hero: net.pid });
    for (const ev of msg.ev || []) world.events.push(ev);
    if (world.alliesList.length !== allies) updateRoomBadge();
    if (msg.heavy) refreshMenus();
  }

  /** Friend: the host tick this screen is showing right now (updates glide from one to the next). */
  function shownTick() {
    if (!net || net.lastTick == null) return null;
    const alpha = Math.min(1, (performance.now() - net.snapAt) / net.snapGap);
    return net.lastTick - net.gapTicks * (1 - alpha);
  }

  /**
   * Friend: what a command does here before the host answers (0.41.1). Moving starts at once
   * (drawn ahead of where the host has you, by about the round trip; see predictedOffset) and
   * the parry stance shows the moment it is pressed. The host's next updates take over.
   */
  function predictLocally(c) {
    const p = world.player;
    if (c.type === 'move' || (c.type === 'attackMove' && c.x != null)) {
      // (holding the button sends a new target every moment: the walk keeps going, so its lead does too)
      const prev = net.intent;
      net.intent = { x: c.x, z: c.z, t: prev ? prev.t : performance.now(), seenMove: prev ? prev.seenMove : false };
    }
    else if (c.type === 'stop' || c.type === 'attack' || c.type === 'cast' || c.type === 'warp' || c.type === 'travel') net.intent = null;
    if (c.type === 'parry' && !(p.parryT > 0) && !(p.parryCd > 0) && !p.dead) {
      const pre = CONFIG.PARRY_PRESETS[settings.parryPreset] || CONFIG.PARRY_PRESETS[CONFIG.DEFAULT_PARRY_PRESET];
      p.parryT = pre.window;
      p.parryAge = 0;
    }
  }

  /** Friend: how far ahead of the host's position to draw this player's own hero while it walks. */
  const WALK_PACE = 1.8; // (0.96.1) as the sim's
  function predictedOffset(alpha) {
    const p = world.player;
    const it = net && net.intent;
    if (!it || p.dead || p.dash || p.leap || p.heldT > 0 || p.lockT > 0) { // (1.11.3) held still (the Stolen Step) or Mind-Locked: no lead
      if (net) net.intent = null;
      return null;
    }
    const now = performance.now();
    const ax = p.px + (p.x - p.px) * alpha, az = p.pz + (p.z - p.pz) * alpha;
    const dx = it.x - ax, dz = it.z - az;
    const d = Math.hypot(dx, dz);
    if (p.moving && !it.seenMove) {
      // the host has started the walk: how long that took is this connection's delay
      it.seenMove = true;
      net.lagEst = net.lagEst * 0.7 + Math.min(0.5, (now - it.t) / 1000) * 0.3;
    }
    if (d < 0.15 || now - it.t > 6000 || (it.seenMove && !p.moving && d < 1)) {
      net.intent = null;
      return null;
    }
    const speed = p.walkPace ? WALK_PACE : (p.stats && p.stats.ms) || 6; // (0.96) walking: lead at a walk (a run's lead was the spike on every turn)
    const lead = Math.min(d, speed * Math.min(net.lagEst, (now - it.t) / 1000));
    return { dx: (dx / d) * lead, dz: (dz / d) * lead, facing: Math.atan2(dz, dx) };
  }

  /**
   * (0.54.11) The drawn lead eases toward the predicted one instead of jumping to it: a new
   * direction, a stop or the host catching up used to move the hero a body-length in one frame.
   */
  function smoothPrediction(target, dt) {
    const s = net.predShown || (net.predShown = { dx: 0, dz: 0, facing: 0 });
    const tx = target ? target.dx : 0, tz = target ? target.dz : 0;
    const k = 1 - Math.exp(-dt * 9);
    s.dx += (tx - s.dx) * k;
    s.dz += (tz - s.dz) * k;
    if (target) s.facing = target.facing;
    if (!target && Math.hypot(s.dx, s.dz) < 0.02) return null;
    return { dx: s.dx, dz: s.dz, facing: target ? target.facing : world.player.facing };
  }

  /** Leave (or close) the room. Progress is already saved. */
  function leaveRoom(why) {
    if (!net) return;
    const was = net;
    net = null;
    if (was.stopProbe) was.stopProbe(); // (1.9.23)
    if (was.role === 'host') {
      for (const pid of was.room.friends.keys()) {
        const h = world.heroByPid(pid);
        if (h) was.room.sendTo(pid, { t: 'save', save: world.as(h, () => world.toSave()), gold: h.player.gold, tickets: h.player.tickets });
      }
      persist();
    }
    was.room.close();
    hud.setRoom(null);
    closePlayers();
    closeChat();
    save = loadSave(charKey());
    world = makeWorld({ save });
    resetViews();
    setMode('title');
    $('title-save').textContent = why;
  }

  // ------------------------------------------------- (0.56.4) when the server world lets you go
  /**
   * The server world closed the connection. Its last save has already arrived (it is sent first), so
   * say so plainly. On an update (code 1012), watch for it to come back and offer to reload into the
   * new version and rejoin in one click.
   */
  function serverDropped(why, code) {
    const was = net;
    const url = was && was.url;
    const pass = was && was.pass;
    const alone = !!(was && was.alone);
    leaveRoom(why);
    const update = code === 1012;
    showNotice({
      title: update ? 'The server world is updating' : 'Disconnected from the server world',
      text: update
        ? 'The server restarts with the new version of the game each time the game is updated. Your hero was saved just before it closed, so nothing is lost. It usually takes one to three minutes: the server restarts, and the website publishes the new page. The line below says where that stands, and the button turns on when both are ready; then one click reloads the page and rejoins by itself.'
        : `${why} Your hero is saved up to the last few seconds.`,
      go: update ? 'Reload and rejoin' : 'Rejoin',
      onGo: () => {
        if (update) reloadToRejoin(url, alone, Date.now(), 0);
        else if (url) {
          hideNotice();
          joinWith(new ServerRoom({ onMessage: onNetMessage, onClose: (w, c) => serverDropped(w, c) }), url, null, $('btn-server'), { pass, ...(alone ? { alone: true } : {}), ...(settings.channel ? { channel: settings.channel } : {}) }).then((ok) => {
            if (!ok) {
              const msg = $('mp-msg').textContent;
              openMp();
              mpMsg(msg, false);
            }
          });
        }
      },
      watch: url,
      update, // (1.54) an update: the button waits until the server AND the website are on the new version
    });
  }
  let noticeWatch = null;
  function showNotice({ title, text, go, onGo, watch, update }) {
    $('notice-title').textContent = title;
    $('notice-text').textContent = text;
    const btn = $('btn-notice-go');
    btn.textContent = go;
    btn.onclick = onGo;
    btn.disabled = false;
    const st = $('notice-status');
    st.textContent = '';
    st.className = 'setting-desc';
    $('notice').classList.remove('hidden');
    clearInterval(noticeWatch);
    if (watch) {
      // (1.54) Ko Ko: "when disconnected due to game updates, it says server is ready right away but still doesn't work
      // when reconnected is pressed, several times until a few mins later. should say not ready if it is not ready."
      // It said "It is back" as soon as anything answered: the old server, still closing, answered; and a new server is
      // no use until the website has published the page that matches it. Ready now means all three: a server that
      // started after this one let go, open, and the website's newest page speaking the same version as that server.
      const since = Date.now();
      const wait = (why) => { st.textContent = `Not ready yet: ${why}`; st.className = 'setting-desc'; if (update) { btn.disabled = Date.now() - since < 240000; btn.textContent = btn.disabled ? 'Not ready yet' : `${go} anyway`; } };
      wait('the server world is restarting...');
      const check = async () => {
        const h = await serverHealth(watch, 2500);
        if ($('notice').classList.contains('hidden')) return clearInterval(noticeWatch);
        if (!h || !h.open) return wait('the server world is restarting...');
        if (update) {
          const fresh = h.startedAt != null ? h.startedAt > since - 5000 : (h.upMinutes || 0) * 60000 < Date.now() - since + 45000;
          if (!fresh) return wait('the old server is still closing...');
          let site = null;
          try { const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); site = res.ok ? await res.json() : null; } catch { site = null; }
          if ($('notice').classList.contains('hidden')) return clearInterval(noticeWatch);
          if (h.v && site && site.net && site.net !== h.v) return wait('the server is back; the website is still publishing the new version (a minute or two)...');
          if (h.v && !site && /^https?:$/.test(location.protocol)) return wait('the server is back; checking the website...');
        }
        st.textContent = update ? 'Ready: the server world and the website are both on the new version.' : 'It is back.';
        st.className = 'setting-desc ok';
        btn.disabled = false; btn.textContent = go;
        clearInterval(noticeWatch);
      };
      noticeWatch = setInterval(check, 4000);
      setTimeout(check, 1500);
    }
  }
  function hideNotice() {
    $('notice').classList.add('hidden');
    clearInterval(noticeWatch);
  }
  $('btn-notice-ok').addEventListener('click', hideNotice);
  // (0.59) After an Echo Ring boss: the spoils are safe. Take them home, or push on.
  let lastRingPaid = null;
  function showRingBank(ev) {
    if (!world.ring || (net && !net.server)) return;
    $('ring-bank-text').textContent = `Wave ${ev.n} cleared. This run has given you ${ringText(world.ring, ev.pot)} so far.`;
    $('btn-ring-on').innerHTML = `Push on <kbd>${esc((nextWaveKey() || 'Enter').toUpperCase())}</kbd>`; // (0.62.2) the key that pushes on
    $('ring-bank').classList.remove('hidden');
  }
  function ringLeave() {
    if ($('ring-bank').classList.contains('hidden') || !world.ring || world.mode !== 'arena') return false;
    $('ring-bank').classList.add('hidden');
    applyNow({ type: 'ringLeave' });
    if (net && net.server) return true; // (0.59) the server takes you home, spoils and all
    enterTown();
    if (lastRingPaid) hud.banner('Home from the Ring', `${lastRingPaid.got}, after wave ${lastRingPaid.wave}`);
    return true;
  }
  $('btn-ring-leave').addEventListener('click', ringLeave);
  $('btn-ring-on').addEventListener('click', () => {
    $('ring-bank').classList.add('hidden');
    applyNow({ type: 'ringOn' });
  });
  // (0.58) A rift that is over: home at once (its spoils come too), or stay and walk out when ready
  function showRiftHome(won) {
    const host = !net || net.server || net.role === 'host';
    $('rift-home-text').textContent = won ? 'Rift cleared. Your spoils come with you.' : 'The rift is over. Your spoils come with you.';
    $('btn-rift-home').disabled = !host;
    $('btn-rift-home').title = host ? '' : 'The host takes everyone home';
    $('rift-home').classList.remove('hidden');
  }
  function riftHome() {
    if ($('rift-home').classList.contains('hidden') || $('btn-rift-home').disabled) return false;
    $('rift-home').classList.add('hidden');
    applyNow({ type: 'riftHome' });
    return true;
  }
  $('btn-rift-home').addEventListener('click', riftHome);
  $('btn-rift-stay').addEventListener('click', () => {
    $('rift-home').classList.add('hidden');
    hud.feedText('Stay as long as you like. Step into the portal, or press H, to go home.');
  });
  /**
   * (0.57.8) Reload into the newest page and rejoin by yourself. What to rejoin rides in the address
   * (not sessionStorage, which Firefox can refuse when the site's storage is full, so the page came
   * back without rejoining), and the changed address also means the newest page is fetched.
   */
  function reloadToRejoin(url, alone, at, tries) {
    loadFresh({ rejoin: `${Math.floor(at / 1000).toString(36)}.${tries}`, rjalone: alone ? '1' : null, rjserver: url && url !== DEFAULT_SERVER ? url : null });
  }
  // Back from "Reload and rejoin": straight into the server world (the passcode is remembered).
  let rejoining = false;
  (() => {
    let rj = null;
    try {
      const q = new URLSearchParams(location.search);
      const tag = q.get('rejoin');
      if (tag) {
        const [at, tries] = tag.split('.');
        rj = { url: q.get('rjserver') || DEFAULT_SERVER, at: parseInt(at, 36) * 1000, tries: Number(tries) || 0, alone: q.get('rjalone') === '1' };
        tidyAddress(['rejoin', 'rjalone', 'rjserver']);
        rejoining = true;
      }
    } catch (err) {
      rj = null; // (nothing to rejoin)
    }
    if (!rj || !(Date.now() - rj.at < 10 * 60 * 1000)) return;
    setTimeout(async () => {
      openMp();
      if (!settings.serverPass && !(await isPublic(rj.url))) return mpMsg('Type the server world\'s passcode once, then join again.', false);
      mpMsg('Rejoining the server world...');
      const ok = await joinWith(new ServerRoom({ onMessage: onNetMessage, onClose: (w, c) => serverDropped(w, c) }), rj.url, null, $('btn-server'), { pass: settings.serverPass || '', ...(rj.alone ? { alone: true } : {}), ...(settings.channel ? { channel: settings.channel } : {}) });
      rejoining = false;
      const tries = rj.tries + 1;
      if (!ok && tries < 8 && /different versions|did not answer|Could not reach|closed the connection/.test($('mp-msg').textContent)) {
        // The server came back before the website finished publishing the new version (or is still
        // starting): wait a little, then reload and try again.
        mpMsg('The new version of the game is still on its way. Trying again in 20 seconds...');
        setTimeout(() => reloadToRejoin(rj.url, rj.alone, rj.at, tries), 20000);
      }
    }, 600);
  })();

  function refreshMenus() {
    if (mode === 'gear') {
      // (1.13.8) not while a choice is open in it (a drop-down, a box being ticked): redrawn then, it closed under the
      // pointer and the choice was lost, so it took several tries online, where it redraws whenever the bag changes
      const a = document.activeElement;
      if (a && /^(SELECT|INPUT)$/.test(a.tagName) && a.closest('#inventory')) {
        if (!a.dataset.later) { a.dataset.later = '1'; a.addEventListener('blur', () => { if (mode === 'gear') refreshMenus(); }, { once: true }); }
      } else inventory.render(world);
      renderTrade();
    }
    else if (mode === 'talk') renderTalk();
    else if (mode === 'talents') renderTalents();
    else if (mode === 'festival') renderFestival(); // (1.13.8)
    else if (mode === 'journal') renderJournal();
    hud.setGearBadge(Inventory.upgradeCount(world));
    talentBadge();
  }

  $('btn-mp-close').addEventListener('click', () => setMode('title'));
  $('btn-server').addEventListener('click', joinServer);
  $('mp-server').value = settings.serverUrl || DEFAULT_SERVER;
  // (0.55.2) the list of server worlds, each with who is on right now; "Another address" for testing
  {
    const pick = $('mp-server-pick');
    const list = SERVERS.some((s) => s.url === DEFAULT_SERVER) ? SERVERS : [{ id: 'custom-default', name: 'This address', region: '', url: DEFAULT_SERVER }, ...SERVERS];
    pick.innerHTML = list.map((s) => `<option value="${esc(s.url)}">${esc(s.name)}${s.region ? ' · ' + esc(s.region) : ''}</option>`).join('') + '<option value="">Another address...</option>';
    const current = $('mp-server').value;
    pick.value = list.some((s) => s.url === current) ? current : '';
    const sync = () => {
      $('mp-server-row').classList.toggle('hidden', pick.value !== '');
      if (pick.value) $('mp-server').value = pick.value;
    };
    pick.addEventListener('change', sync);
    sync();
    let checked = false;
    mpHealth = () => {
      if (checked) return;
      checked = true;
      for (const s of list) serverHealth(s.url).then((h) => {
        const o = [...pick.options].find((x) => x.value === s.url);
        if (o) o.textContent = `${s.name}${s.region ? ' · ' + s.region : ''} · ${h ? (h.open ? `${h.players} of ${h.max} online` : 'closed') : 'not answering'}`;
        if (h) { publicSeen.set(s.url, !!h.public); if (pick.value === s.url || list.length === 1) showPassStep(!h.public); } // (2.18.0) no passcode step for a public server
      });
    };
  }
  // (1.9.23) Opened from an invite link (#join=passcode): saved, taken out of the address bar, and the title says so
  try {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    const inv = (h.get('join') || '').trim();
    if (inv && inv.length <= 64) {
      settings.serverPass = inv;
      const srv = h.get('server');
      if (srv && /^wss:\/\//.test(srv)) settings.serverUrl = srv;
      storeSettings(settings);
      history.replaceState(null, '', location.pathname + location.search);
      $('title-invited').classList.remove('hidden');
    }
  } catch (err) {
    /* no address bar */
  }
  // (1.5.15) not filled back in (Chrome took the filled-then-hidden box for a login): empty, the saved one is used
  if (settings.serverPass) $('mp-pass').placeholder = 'Passcode saved (type to change it)';
  // (0.57.2) Hold the eye to see the passcode; it hides again the moment you let go.
  {
    const peek = $('btn-peek');
    const show = (on) => {
      $('mp-pass').type = on ? 'text' : 'password';
      peek.classList.toggle('on', on);
    };
    peek.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      peek.setPointerCapture(e.pointerId);
      show(true);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) peek.addEventListener(ev, () => show(false));
    peek.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        show(true);
      }
    });
    peek.addEventListener('keyup', () => show(false));
  }

  // ---------------------------------------------------------------------------
  // (0.57) Your account on the server world: Google first, Discord as well, and the one-time import
  // ---------------------------------------------------------------------------
  const acct = { base: '', cfg: null, info: null, googleMode: 'login', busy: false, fresh: null, code: null, linkCode: null };
  // (2.6.8) the website opened from the desktop app to bring an account to Steam: ?link=CODE (see game-server/link.mjs)
  try { const lc = new URLSearchParams(location.search).get('link'); if (lc && /^[A-Za-z0-9]{8}$/.test(lc)) acct.linkCode = lc.toUpperCase(); } catch (e) { /* no address */ }
  const acctMsg = (text, ok) => {
    const el = $('acct-msg');
    el.textContent = text || '';
    el.className = 'setting-desc' + (ok === undefined ? '' : ok ? ' ok' : ' bad');
  };
  function signedOutElsewhere(base, socket=false) {
    if (!Online.sessionFor(base)) return;
    Online.setSession(base,'',socket);
    if (acct.base===base) acct.info=null;
    if (net) leaveRoom('Signed out.');
    else setMode('title');
    renderAccount();
    refreshTitle();
    showNotice({title:'Signed out',text:'Your account signed in from another window or device, or your session ended. Sign in again to play here.',go:'Back to login',onGo:hideNotice});
  }
  if (LIVE_SITE) Online.watchSession(()=>acct.base,signedOutElsewhere);
  async function refreshAccount() {
    const base = Online.baseOf($('mp-server').value.trim() || DEFAULT_SERVER);
    acct.base = base;
    let cfg = null;
    try {
      cfg = await Online.call(base, '/auth/config', { auth: false });
    } catch (err) {
      cfg = null; // (no accounts on this server: it takes characters from this browser, as before)
    }
    if (acct.base !== base) return;
    acct.cfg = cfg && (cfg.google || cfg.discord) ? cfg : null;
    acct.info = null;
    if (acct.cfg && Online.sessionFor(base)) {
      try {
        const result = await (LIVE_SITE ? Online.restore(base) : Online.call(base, '/account'));
        if (acct.base!==base || !Online.sessionFor(base)) return;
        acct.info = result.account;
      } catch (err) {
        if (err.status === 401) Online.setSession(base, '');
      }
    }
    renderAccount();
  }
  function localChars() {
    const out = [];
    for (const c of CLASS_IDS) {
      const sv = loadSave(c);
      if (sv) out.push(`${CLASSES[c].name} level ${shownLevel(sv)}${sv.rebirth && sv.rebirth.n ? ` (${sv.rebirth.n} rebirth${sv.rebirth.n === 1 ? '' : 's'})` : ''}`);
    }
    return out;
  }
  function renderAccount() {
    if (mode === 'title') queueMicrotask(loginView); // (2.3.1) the login page follows who is signed in
    const box = $('acct');
    box.classList.toggle('hidden', !acct.cfg);
    $('js-acct').classList.toggle('hidden', !acct.cfg); // (1.9.23) no accounts on this server: no step for it
    if (!acct.cfg) return;
    const inn = !!acct.info;
    $('acct-tag').textContent = inn ? 'Signed in' : 'Signed out';
    $('acct-tag').classList.toggle('in', inn);
    if (inn) Online.cacheName(acct.base, acct.info.name);
    if (mode === 'title') refreshTitle();
    $('acct-out').classList.toggle('hidden', inn);
    $('acct-in').classList.toggle('hidden', !inn);
    $('btn-acct-discord').classList.toggle('hidden', !acct.cfg.discord);
    $('btn-acct-steam').classList.toggle('hidden', !acct.cfg.steam || !!acct.linkCode);
    // (2.6.8) Steam first; on the desktop, Steam only (Google refuses to sign in inside an app's window)
    $('acct-web-note').classList.toggle('hidden', !acct.cfg.steam || DESKTOP || !!acct.linkCode);
    $('acct-google').classList.toggle('hidden', DESKTOP);
    if (DESKTOP) $('btn-acct-discord').classList.add('hidden');
    $('acct-fresh').classList.toggle('hidden', inn || !acct.fresh);
    $('acct-code').classList.toggle('hidden', !acct.code);
    $('acct-linkweb').classList.toggle('hidden', !acct.linkCode);
    $('btn-bring-heroes').classList.toggle('hidden', !(inn && acct.info.steam && !acct.info.google && !acct.info.discord && !acct.code)); // (2.15.7) with heroes too: the website offers to merge
    $('btn-bring-heroes').textContent = Object.keys(acct.info?.chars || {}).length ? 'Merge with a Google or Discord account' : 'Bring heroes from a Google or Discord account';
    $('btn-claim-link').classList.toggle('hidden', !(inn && acct.linkCode));
    $('btn-link-steam').classList.toggle('hidden', !inn || !acct.cfg.steam);
    $('btn-link-steam').textContent = acct.info?.steam ? 'Unlink Steam' : 'Link Steam for shared characters';
    $('js-acct').classList.toggle('done', inn); // (1.9.23)
    if (!inn) {
      acct.googleMode = 'login';
      if (!DESKTOP) drawGoogle($('acct-google'), 'signin_with'); // (2.6.8) not in the app: Google refuses app windows
      return;
    }
    const a = acct.info;
    $('acct-name').textContent = a.name;
    $('acct-ways').textContent = '· ' + [a.google && 'Google', a.discord && 'Discord', a.steam && 'Steam'].filter(Boolean).join(' and ');
    // add the other way to sign in, or take one away (only while another remains)
    const link = $('acct-link');
    link.innerHTML = '';
    if (!a.google && acct.cfg.google && !DESKTOP) {
      const g = document.createElement('div');
      link.appendChild(g);
      acct.googleMode = 'link';
      drawGoogle(g, 'continue_with');
      const note = document.createElement('span');
      note.className = 'setting-desc';
      note.textContent = 'Add Google, to sign in with either.';
      link.appendChild(note);
    }
    if (!a.discord && acct.cfg.discord && !DESKTOP) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'acct-discord';
      b.textContent = 'Add Discord';
      b.addEventListener('click', () => discordSignIn('link'));
      link.appendChild(b);
    }
    if (a.google && a.discord) {
      for (const pv of ['google', 'discord']) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'link-btn';
        b.textContent = `Remove ${pv === 'google' ? 'Google' : 'Discord'}`;
        b.addEventListener('click', (e) => armThenRun(e.currentTarget, `Click again: stop signing in with ${pv === 'google' ? 'Google' : 'Discord'}`, () => acctDo('/account/unlink', { provider: pv }, 'Removed.')));
        link.appendChild(b);
      }
    }
    // the one-time import
    const here = localChars();
    const canImport = a.importOpen !== false && !a.imported && here.length > 0; // (1.86) closed on the server unless it says otherwise
    $('acct-import').classList.toggle('hidden', !canImport);
    if (canImport) {
      $('acct-import-desc').textContent = `Once only, so do it from the browser with your most progress. This browser has: ${here.join(', ')}; ${account.gold} gold and ${account.tickets} shards. They become your online characters (any you have started online are replaced), and copies stay in this browser for playing offline.`;
    }
    const online = Object.entries(a.chars || {}).map(([c, v]) => `${CLASSES[c] ? CLASSES[c].name : c} ${v.level}`);
    $('acct-chars').textContent = online.length ? `Your online characters: ${online.join(' · ')} · ${a.wallet.gold} gold, ${a.wallet.tickets} shards.` : 'No online characters yet. Join to start one, or bring yours from this browser.';
    for (const c in a.chars || {}) Online.cacheChar(acct.base, c, a.chars[c]);
    for (const c in a.chars || {}) tutMark(a.chars[c].tut); // (2.4) every tutorial any of the account's characters has seen
  }
  function drawGoogle(el, text) {
    if (!acct.cfg || !acct.cfg.google) return;
    el.innerHTML = '';
    Online.loadGoogle()
      .then((gid) => {
        gid.initialize({ client_id: acct.cfg.google, callback: (r) => googleSignIn(r.credential), ux_mode: 'popup', auto_select: false });
        const wide = el.closest && el.closest('#login-acct'); // (2.3.1) on the login page: as wide as the box
        gid.renderButton(el, { theme: 'filled_black', size: 'large', shape: wide ? 'rectangular' : 'pill', text: wide ? 'continue_with' : text, ...(wide ? { width: 344, logo_alignment: 'center' } : {}) });
      })
      .catch((err) => acctMsg(err.message, false));
  }
  async function googleSignIn(credential) {
    const mode = acct.googleMode;
    try {
      const r = await Online.call(acct.base, '/auth/google', { method: 'POST', body: { credential, mode }, auth: mode === 'link' });
      if (r.session) Online.setSession(acct.base, r.session);
      acct.info = r.account;
      acctMsg(mode === 'link' ? 'Google added: you can sign in with either now.' : `Signed in. Welcome, ${r.account.name}.`, true);
      renderAccount();
      if (mode === 'login' && acct.linkCode) { await claimLink(); return; } // (2.6.8) here to bring this account to Steam
      if (mode === 'login' && $('acct').parentElement === $('login-acct') && document.body.contains($('login-box')) && !$('title').classList.contains('hidden')) doLogin(); // (2.3.1) from the login page: straight on
    } catch (err) {
      if (!offerMerge(err)) acctMsg(err.message, false);
    }
  }
  /**
   * (2.15.7) Adding a Google or Discord sign-in that has an Afterwish account of its own: the server offers to merge the
   * two. Say what a merge does; the Merge button says yes (once). True when an offer is shown.
   */
  function offerMerge(err) {
    const P = err && err.data && err.data.merge, offer = err && err.data && err.data.offer;
    if (!P || !offer) return false;
    acct.mergeOffer = offer;
    const names = P.heroes.length ? P.heroes.map((h) => `${h.name} (Lv ${h.level})`).join(', ') : 'no heroes';
    acctMsg(`${err.message} It has ${names}. Every hero is kept${P.clash ? ' (a second hero of a subclass you already have gets a slot of its own)' : ''}; gold, tokens, prizes, dragons and storage are added together${P.bothKeeps ? '; of two Wishkeeps the further one is used and the other kept safe' : ''}. Nothing is deleted.`, false);
    $('btn-merge-offer').classList.remove('hidden');
    return true;
  }
  $('btn-merge-offer').addEventListener('click', async () => {
    const offer = acct.mergeOffer;
    acct.mergeOffer = null;
    $('btn-merge-offer').classList.add('hidden');
    if (!offer) return;
    try {
      const r = await Online.call(acct.base, '/account/merge', { method: 'POST', body: { offer } });
      if (r.session) Online.setSession(acct.base, r.session);
      acct.info = r.account;
      renderAccount();
      const M = r.merged || {};
      acctMsg(`Merged: ${M.heroes || 0} hero${M.heroes === 1 ? '' : 'es'} joined this account${M.clash ? ` (${M.clash} in a slot of its own)` : ''}. You sign in with either now.`, true);
    } catch (err) { acctMsg(err.message, false); }
  });
  async function steamSignIn(mode) {
    const base = acct.base;
    try {
      const { ticket, state } = await Online.providerPopup(base, mode, 'steam');
      if (acct.base !== base) return;
      const result = await Online.call(base, '/auth/steam/finish', { method:'POST', body:{ ticket,state }, auth:mode==='link' });
      if (result.session) Online.setSession(base, result.session);
      if (acct.base !== base) return;
      if (result.fresh) { acct.fresh = result.fresh; renderAccount(); return; } // (2.6.8) new here: start, or bring heroes
      await refreshAccount();
      acctMsg(result.linked ? 'Steam linked. Your online heroes are shared with the desktop game.' : 'Signed in with Steam.', true);
      if (result.session && mode==='login' && !$('title').classList.contains('hidden')) doLogin();
    } catch (err) { acctMsg(err.message, false); }
  }
  $('btn-acct-steam').addEventListener('click', () => steamSignIn('login'));
  $('btn-link-steam').addEventListener('click', e => {
    if (!acct.info?.steam) return steamSignIn('link');
    armThenRun(e.currentTarget, 'Click again to unlink Steam', () => acctDo('/account/unlink', { provider:'steam' }, 'Steam unlinked. Your characters are unchanged.'));
  });
  async function discordSignIn(mode) {
    try {
      const d = await Online.providerPopup(acct.base, mode, 'discord');
      if (d.session) Online.setSession(acct.base, d.session);
      if (d.ticket) { try { await Online.call(acct.base, '/auth/discord/link', { method: 'POST', body: { ticket: d.ticket } }); } catch (err) { if (offerMerge(err)) return; throw err; } } // (2.15.7)
      acctMsg(mode === 'link' ? 'Discord added: you can sign in with either now.' : 'Signed in with Discord.', true);
      await refreshAccount();
      if (mode !== 'link' && acct.linkCode) { await claimLink(); return; } // (2.6.8)
      if (mode !== 'link' && $('acct').parentElement === $('login-acct') && !$('title').classList.contains('hidden')) doLogin(); // (2.3.1) from the login page: straight on
    } catch (err) {
      acctMsg(err.message, false);
    }
  }
  async function acctDo(path, body, okText) {
    try {
      const r = await Online.call(acct.base, path, { method: 'POST', body });
      if (r.account) acct.info = r.account;
      acctMsg(okText, true);
      renderAccount();
      return r;
    } catch (err) {
      acctMsg(err.message, false);
      return null;
    }
  }
  $('btn-acct-discord').addEventListener('click', () => discordSignIn('login'));
  // (2.6.8) Steam as the main way in. Ko Ko, 19 Dec 2026: "lets make steam the main method of login ... Please ensure
  // current players can integrate their google accounts into the new steam account." A new Steam ID chooses: a new
  // account, or a code that the website (signed in with Google or Discord) claims for the account with the heroes.
  $('btn-fresh-new').addEventListener('click', async () => {
    try {
      const r = await Online.call(acct.base, '/auth/steam/create', { method: 'POST', body: { fresh: acct.fresh }, auth: false });
      acct.fresh = null;
      Online.setSession(acct.base, r.session);
      await refreshAccount();
      acctMsg('Welcome to Afterwish.', true);
      if (!$('title').classList.contains('hidden')) doLogin();
    } catch (err) { acct.fresh = null; renderAccount(); acctMsg(err.message, false); }
  });
  $('btn-fresh-old').addEventListener('click', () => beginLink({ fresh: acct.fresh }, false));
  $('btn-bring-heroes').addEventListener('click', () => beginLink({}, true));
  $('btn-code-open').addEventListener('click', () => { if (acct.code) window.open(acct.code.url, '_blank', 'noopener'); });
  $('btn-code-cancel').addEventListener('click', () => { acct.code = null; renderAccount(); acctMsg('Cancelled. Sign in with Steam to try again.', false); });
  $('btn-claim-link').addEventListener('click', () => claimLink());
  async function beginLink(body, auth) {
    try {
      const r = await Online.call(acct.base, '/auth/link/begin', { method: 'POST', body, auth });
      acct.fresh = null;
      acct.code = { code: r.code, secret: r.secret, url: r.url, base: acct.base };
      $('acct-code-val').textContent = r.code;
      renderAccount();
      window.open(r.url, '_blank', 'noopener'); // the desktop app opens it in the player's own browser
      pollLink(acct.code);
    } catch (err) { acct.fresh = null; renderAccount(); acctMsg(err.message, false); }
  }
  async function pollLink(C) {
    for (let i = 0; i < 400 && acct.code === C; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      if (acct.code !== C) return;
      let r;
      try { r = await Online.call(C.base, '/auth/link/poll', { method: 'POST', body: { code: C.code, secret: C.secret }, auth: false }); } catch (err) { continue; }
      if (r.session) {
        acct.code = null;
        Online.setSession(C.base, r.session);
        await refreshAccount();
        acctMsg('Your heroes are here. From now on, Steam signs you in to them.', true);
        if (!$('title').classList.contains('hidden')) doLogin();
        return;
      }
      if (r.error && !r.waiting) { acct.code = null; renderAccount(); acctMsg(r.error, false); return; }
      if (r.error) acctMsg(r.error, false); // claimed was refused on the website (it says why there too)
    }
  }
  async function claimLink() {
    const merge = !!acct.mergeAsk; // (2.15.7) the second press, once the player has read what a merge does
    try {
      const r = await Online.call(acct.base, '/auth/link/claim', { method: 'POST', body: { code: acct.linkCode, ...(merge ? { merge: true } : {}) } });
      acct.linkCode = null; acct.mergeAsk = null;
      $('btn-claim-link').textContent = 'Link this account to Steam';
      if (r.account) acct.info = r.account;
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* fine */ }
      renderAccount();
      if (r.merged) {
        const M = r.merged;
        acctMsg(`Merged: ${M.heroes} hero${M.heroes === 1 ? '' : 'es'} from Steam joined this account${M.clash ? ` (${M.clash} on a subclass you already had, in a slot of its own)` : ''}.${M.bothKeeps ? ' Both had a Wishkeep: the further one is yours now, the other is kept safe.' : ''} Go back to the Afterwish app; it carries on by itself.`, true);
      } else acctMsg('Done: this account now signs in with Steam too. Go back to the Afterwish app; it carries on by itself.', true);
    } catch (err) {
      // (2.15.7) Ko Ko: "take care of all the edge cases ... if player made an account with steam already but then wants
      // to merge with his google account which also has data": the Steam account has heroes of its own, so the two can
      // be merged. Say exactly what happens, then a second press merges.
      const P = err.data && err.data.merge;
      if (P && !merge) {
        acct.mergeAsk = true;
        const names = P.heroes.map((h) => `${h.name} (Lv ${h.level})`).join(', ');
        acctMsg(`Your Steam account has heroes of its own: ${names}. Merge the two accounts? Every hero is kept${P.clash ? ` (a second hero of a subclass you already have gets a slot of its own)` : ''}; gold, tokens, prizes, dragons and storage are added together${P.over ? ` (${P.over} stored pieces that do not fit wait and come in as you make room)` : ''}${P.bothKeeps ? '; of two Wishkeeps the further one is used and the other kept safe' : ''}. Nothing is deleted. Press Merge the two accounts to go ahead.`, false);
        $('btn-claim-link').textContent = 'Merge the two accounts';
        renderAccount();
        return;
      }
      acct.mergeAsk = null; $('btn-claim-link').textContent = 'Link this account to Steam';
      acctMsg(err.message, false); renderAccount();
    }
  }
  /**
   * (0.57.1) Play alone: your online character on the server world, in a Haven of your own, so a
   * signed-in player has one character everywhere (playing alone in the browser keeps its own).
   */
  async function playAlone(url, button) {
    const pass = ($('mp-pass').value || settings.serverPass || '').trim();
    if (!pass && !(await isPublic(url))) { // (2.18.0) a public server asks for none
      openMp();
      mpMsg('Type the server world\'s passcode once (ask whoever runs it), then Play alone.', false);
      return;
    }
    if (pass) { settings.serverPass = pass; storeSettings(settings); }
    if (mode !== 'mp') openMp();
    mpMsg('Going online...');
    const ok = await joinWith(new ServerRoom({ onMessage: onNetMessage, onClose: (w, c) => serverDropped(w, c) }), url, null, button, { pass, alone: true });
    if (!ok && mode !== 'mp') openMp();
  }
  /**
   * (15 Dec) Into Haven with the character chosen (or just through Bram's gate): no window first. Only if it can't go
   * ahead (no passcode, not signed in, the server says no) does the online window come up, with a line saying why.
   */
  async function goOnline(alone, url = DEFAULT_SERVER, channel = 0) {
    const afterOpening = mode === 'play';
    const kin = settings.openingGrant && settings.openingGrant.name;
    const need = acct.cfg && !acct.info ? 'Sign in and type the passcode' : 'Type the passcode';
    const why = afterOpening
      ? `Bram's yard was yours alone. Haven, past the gate, is the town every player shares, so this is where you go online. ${need}, then <b>Join Haven</b>: ${kin ? `your hero and ${esc(kin)} come` : 'your hero comes'} with you.`
      : `Your character is ready. ${need}, then <b>Join Haven</b>.`;
    const pass = (settings.serverPass || '').trim();
    if (!pass && !(await isPublic(url))) { openMp({ lead: why }); mpMsg('The passcode: ask whoever invited you.', false); $('mp-pass').focus(); return false; } // (2.18.0) a public server asks for none
    if (afterOpening) hud.banner('Into Haven', 'Joining everyone else in Haven...');
    const ok = await joinWith(new ServerRoom({ onMessage: onNetMessage, onClose: (w, c) => serverDropped(w, c) }), url, null, $('btn-server'), { pass, ...(alone ? { alone: true } : {}), ...(channel ? { channel } : {}) });
    if (!ok && mode !== 'mp') { const said = $('mp-msg').textContent; openMp({ lead: why }); mpMsg(said, false); }
    return ok;
  }
  $('btn-acct-alone').addEventListener('click', (e) => playAlone($('mp-server').value.trim() || DEFAULT_SERVER, e.currentTarget));
  // (15 Dec) Play online, signed in: the character select first (a passcode not yet given: that step first)
  function playOnline(alone) {
    $('mp-more').open = false;
    if (!passOrPublic()) return openMp({ toChars: true, lead: 'One step before your characters: the passcode. Ask whoever invited you; an invite link fills it in.' });
    onlineGo = () => goOnline(alone);
    openChars('online');
  }
  $('btn-online').addEventListener('click', () => playOnline(false));
  $('btn-acct-out').addEventListener('click', async () => {
    try {
      await Online.call(acct.base, '/auth/logout', { method: 'POST', body: {} });
    } catch (err) {
      /* signed out here either way */
    }
    Online.setSession(acct.base, '');
    Online.cacheName(acct.base, '');
    acct.info = null;
    acctMsg('Signed out.');
    renderAccount();
    if (mode === 'title') refreshTitle(); // (1.74.26)
  });
  $('btn-acct-import').addEventListener('click', (e) => armThenRun(e.currentTarget, 'Click again: bring them (once only)', async () => {
    const saves = {};
    for (const c of CLASS_IDS) {
      const sv = loadSave(c);
      if (sv) saves[c] = sv;
    }
    const r = await acctDo('/account/import', { saves, wallet: { gold: account.gold, tickets: account.tickets, rebirths: account.rebirths || 0 } }, 'Your characters are online now. Join the server world to play them.');
    if (r) acctMsg(`Brought over: ${r.classes.map((c) => CLASSES[c].name).join(', ')}. Join the server world to play them.`, true);
  }));
  $('mp-server-pick').addEventListener('change', () => refreshAccount());
  $('mp-server').addEventListener('change', () => refreshAccount());
  // (1.9.41) sign out from the title too (it was only on the Play online page)
  // (1.74.26) Ko Ko: "in the start menu, the sign out button does not work". It pressed the Play online page's Sign out,
  // which signs out of that page's server (none yet, until the page has been opened) and never redrew the title. Now
  // it signs out of the server the title shows, and the title changes at once.
  $('btn-title-out').addEventListener('click', async () => {
    let base = '';
    try { base = Online.baseOf(DEFAULT_SERVER); } catch { base = ''; }
    if (base) {
      try { await Online.call(base, '/auth/logout', { method: 'POST', body: {} }); } catch { /* signed out here either way */ }
      Online.setSession(base, '');
      Online.cacheName(base, '');
    }
    if (acct.base === base) { acct.info = null; renderAccount(); }
    refreshTitle();
    $('title-save').textContent = 'Signed out.';
  });
  // (1.9.23) Invite links: the game's address with the passcode after the #, which never leaves the browser
  // (the part after # is not sent to any server, so it stays out of logs); opening one saves it and says so
  $('btn-invite').addEventListener('click', async () => {
    const pass = ($('mp-pass').value || settings.serverPass || '').trim();
    const msg = $('invite-msg');
    if (!pass) {
      msg.textContent = 'Type the passcode first.';
      return;
    }
    const custom = settings.serverUrl ? `&server=${encodeURIComponent(settings.serverUrl)}` : '';
    const link = `${location.origin === 'null' ? 'https://afterwish.stunnedgames.net/' : location.origin + location.pathname}#join=${encodeURIComponent(pass)}${custom}`;
    try {
      await navigator.clipboard.writeText(link);
      msg.textContent = 'Copied. Paste it to a friend.';
    } catch (err) {
      msg.textContent = link; // (no clipboard here: shown, to copy by hand)
    }
  });
  for (const id of ['mp-server', 'mp-pass']) $(id).addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') joinServer();
  });

  // ---------------------------------------------------------------------------
  // The server world (0.55): chat (Enter) and the players panel (O)
  // ---------------------------------------------------------------------------
  const chatLog = document.createElement('div');
  chatLog.id = 'chat-log';
  document.body.appendChild(chatLog);
  const chatBox = document.createElement('input');
  chatBox.id = 'chat-input';
  chatBox.maxLength = 140;
  chatBox.placeholder = 'Say something to everyone (Enter to send, Esc to close)';
  chatBox.autocomplete = 'off';
  chatBox.className = 'hidden';
  document.body.appendChild(chatBox);
  // (2.18.0) Players you have muted: by name, kept on this computer. Only you stop seeing them; Report is what tells the owner.
  const mutedNames = new Set((() => { try { return JSON.parse(localStorage.getItem('afterwish-muted') || '[]').slice(0, 200).map(String); } catch { return []; } })());
  const storeMuted = () => { try { localStorage.setItem('afterwish-muted', JSON.stringify([...mutedNames].slice(-200))); } catch { /* private window */ } };
  function chatLine(text, note = false) {
    const el = document.createElement('div');
    el.className = 'chat-line' + (note ? ' note' : '');
    el.textContent = text;
    chatLog.appendChild(el);
    while (chatLog.children.length > 8) chatLog.firstChild.remove();
    setTimeout(() => el.classList.add('old'), 15000);
  }
  function openChat() {
    chatBox.classList.remove('hidden');
    chatLog.classList.add('open');
    chatBox.focus();
  }
  function closeChat() {
    chatBox.value = '';
    chatBox.classList.add('hidden');
    chatLog.classList.remove('open');
    chatBox.blur();
    if (!net) chatLog.textContent = '';
  }
  chatBox.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      const text = chatBox.value.trim();
      if (text && net && net.server) net.room.send({ t: 'cmd', cmd: { type: 'chat', text } });
      closeChat();
    } else if (e.key === 'Escape') closeChat();
  });

  let playersOpen = false;
  const playersPanel = document.createElement('div');
  playersPanel.id = 'players-panel';
  playersPanel.className = 'hidden';
  document.body.appendChild(playersPanel);
  const FIELD_CAP = 8; // (1.87) heroes in one channel of a shared road (the server's FIELD.cap)
  const LFG_WHYS = { level: 'Levelling', quests: 'Quests', breach: 'A Breach', wyrm: 'A wild dragon', boss: 'A boss', any: 'Anything' }; // (1.87) the server's LFG.whys
  const MAP_NAME = (id) => (MAPS[id] ? MAPS[id].name : id === 'rift' ? 'an Echo Rift' : id === 'delve' ? 'a delve' : id === 'ring' ? 'the Echo Ring' : id);
  // (1.21) New cosmetics: a dot on the Inventory and its Cosmetics tab until each is worn or tried on
  function updateCosmeticsDot() {
    const n = world && mode !== 'title' ? countNewCosmetics(world, inventory.cosUi) : 0;
    for (const id of ['btn-gear', 'town-gear', 'tab-cos']) { const el = $(id); if (el) { el.classList.toggle('cos-new', n > 0); el.dataset.cosNew = n > 0 ? String(n) : ''; } }
  }
  inventory.cosUi.rankFor = (pid) => rankFor(pid);
  inventory.cosUi.onSeen = () => updateCosmeticsDot();
  setInterval(updateCosmeticsDot, 4000);
  // (1.21) Ranks. Yours comes from the server (your account's best on the Nightmare Board); played alone, the last one
  // the server gave is shown. Everyone else's comes with the roster.
  const RANK_KEY = 'afterwish-rank-v1';
  let myRank = (() => { try { return JSON.parse(localStorage.getItem(RANK_KEY) || 'null'); } catch { return null; } })();
  function noteMyRank(r) {
    const was = myRank ? rankIndex(myRank.ess) : null;
    myRank = { ess: Number(r.ess) || 0, cls: r.cls || '', here: Number(r.here) || 0 };
    try { localStorage.setItem(RANK_KEY, JSON.stringify(myRank)); } catch { /* private mode */ }
    const now = rankIndex(myRank.ess);
    if (was != null && now > was) {
      const R = RANKS[now];
      sfx.levelUp && sfx.levelUp();
      hud.rare(`Rank up: ${R.name}`, `Your best on the Nightmare Board has passed ${fmtEss(R.at)} Essence.${R.trail && !(RANKS[was] && RANKS[was].trail === R.trail) ? ' A new trail is yours: see your Inventory\'s Cosmetics tab.' : ''}`);
      updateCosmeticsDot();
    }
  }
  /** A player's rank ({ ess, cls, here }): yours, or another's from the roster; with no word from a server, the first. */
  const rankFor = (pid) => (pid === 'me' || (net && pid === net.pid) ? myRank : net && net.ranks && net.ranks.get(pid)) || { ess: 0, cls: '', here: 0 };
  hud.rankFor = rankFor;
  hud.lfgFor = (pid) => (net && net.lfg && net.lfg.get(pid)) || null; // (1.87) looking for a party, over their head
  renderer.rankFor = rankFor;
  renderer.trailFor = (pid) => (pid === 'me' ? !!world.player.rankTrail : !!(net && net.trails && net.trails.get(pid)));
  /** A rank badge for a list: its name in its colour (and the class it came from, when asked). */
  const rankBadge = (ess, cls) => { const R = rankOf(ess); return `<span class="rank-badge r-${R.id}" style="--rc:${rankCss(R)}" title="${esc(R.name)}: ${fmtEss(ess)} Essence${cls && CLASSES[cls] ? ` as a ${esc(CLASSES[cls].name)}` : ''}">${esc(R.name)}${cls && CLASSES[cls] ? ` <i>${esc(CLASSES[cls].name)}</i>` : ''}</span>`; };
  function renderPlayers() {
    const r = net && net.roster;
    if (!r) {
      playersPanel.innerHTML = '<p>Waiting for the server...</p>';
      return;
    }
    const me = net.pid;
    const party = r.party ? new Set(r.party.members) : new Set();
    // (1.13.4) anyone may invite someone who has no party (with none of your own, you lead the new one); someone in
    // a party is asked instead (the request goes to its leader); only the leader removes or hands on the lead
    const myParty = r.party ? r.party.id : 0;
    const full = !!(r.party && r.party.everyone && r.party.everyone.length >= 4);
    const asks = new Set((r.party && r.party.asks) || []);
    const where = (pl) => (pl.map === 'town' && pl.haven ? `Haven ${pl.haven}` : MAP_NAME(pl.map) + (pl.ch > 1 ? `, channel ${pl.ch}` : '')); // (1.87) a shared road's channel
    const rows = r.players.map((pl) => {
      const mine = pl.pid === me;
      const inParty = party.has(pl.pid);
      let btn = '';
      if (!mine && r.invites.includes(pl.pid)) btn = `<button type="button" data-act="partyAccept" data-pid="${pl.pid}" class="primary">Accept invite</button><button type="button" data-act="partyDecline" data-pid="${pl.pid}" class="ghost">No</button>`;
      if (!mine) btn = `<button type="button" data-act="inspect" data-pid="${pl.pid}" class="ghost" title="Their gear, combat power and talents">Inspect</button>`; // (0.62)
      if (!mine && r.invites.includes(pl.pid)) btn += `<button type="button" data-act="partyAccept" data-pid="${pl.pid}" class="primary">Accept invite</button><button type="button" data-act="partyDecline" data-pid="${pl.pid}" class="ghost">No</button>`;
      else if (!mine && asks.has(pl.pid)) btn += `<button type="button" data-act="partyAdmit" data-pid="${pl.pid}" class="primary" title="They asked to join your party">Let them in</button><button type="button" data-act="partyRefuse" data-pid="${pl.pid}" class="ghost">No</button>`;
      else if (!mine && inParty) btn += `<button type="button" data-act="joinMember" data-pid="${pl.pid}" class="ghost" title="Travel to their map, into their copy of it (a map you have been to)">Go to them</button>`;
      else if (!mine && pl.party && pl.party !== myParty) btn += `<button type="button" data-act="partyAsk" data-pid="${pl.pid}" class="ghost" title="They are in a party: ask its leader to let you in${myParty ? ' (you would leave yours)' : ''}">Ask to join</button>`;
      else if (!mine && !full) btn += `<button type="button" data-act="partyInvite" data-pid="${pl.pid}" class="ghost" title="${myParty ? 'Invite them into your party' : 'Start a party with them: you lead it'}">Invite to party</button>`;
      const rk = pl.rank || { ess: 0 };
      const lowHere = pl.cls && rk.cls && rk.cls !== pl.cls && rankIndex(rk.here) < rankIndex(rk.ess); // (1.21) on a weaker class than their best
      return `<tr class="${mine ? 'me' : ''}${inParty ? ' party' : ''}"><td>${rankBadge(rk.ess, rk.ess > 0 ? rk.cls : '')}${lowHere ? ` <span class="rank-here" title="Their rank on the class they are playing now">here: ${esc(rankOf(rk.here).name)}</span>` : ''}<br>${esc(pl.name)}${pl.title ? ` <span class="title-tag">${esc(pl.title)}</span>` : ''}${mine ? ' (you)' : ''}${inParty ? ' <span class="tag">party</span>' : ''}</td><td>${pl.cls ? esc(CLASSES[pl.cls] ? CLASSES[pl.cls].name : pl.cls) : ''} ${pl.level || ''}${pl.breach ? ` <span class="tag breach-tag" title="Best Unbound Breach sealed">Breach ${pl.breach}</span>` : ''}</td><td>${esc(where(pl))}</td><td>${btn}</td></tr>`;
    });
    // (1.9.9) the server's best Breach sealers, online or not
    const board = (title, list) => Array.isArray(list) && list.length
      ? `<h4 class="breach-board-h">${title}</h4><ol class="breach-board">${list.map((b) => `<li><b>${esc(b.name)}</b> <span>${b.cls && CLASSES[b.cls] ? esc(CLASSES[b.cls].name) : ''}</span> <em>level ${Number(b.best) || 0}</em></li>`).join('')}</ol>`
      : '';
    const top = board('Breach leaderboard: this week', r.breachWeek) + board('Breach leaderboard: all time', r.breachTop); // (1.9.17)
    // (1.12.10) your party, offline members too: the leader can remove someone or hand on the lead
    let partyBox = '';
    if (r.party && r.party.everyone) {
      const lead = r.party.leader === me;
      // (1.21.1) the leader offline: whoever leads meanwhile is the sub-leader (marked), and hands it back when they return
      const sub = r.party.sub || 0;
      const leaderName = (r.party.everyone.find((m) => m.lead) || {}).name || 'the leader';
      partyBox = `<div class="party-box"><h4>Your party <small>${lead && sub === me ? `you are sub-leader until ${esc(leaderName)} is back` : lead ? 'you lead it' : 'stays together through class changes and time offline'}</small></h4><ul>${r.party.everyone.map((m) => `<li class="${m.pid ? 'on' : 'off'}"><b>${esc(m.name)}</b>${m.lead ? ' <span class="lead-tag" title="Party leader">♛ leader</span>' : ''}${sub && m.pid === sub ? ` <span class="lead-tag sub-tag" title="Leads while ${esc(leaderName)} is offline: can let people in, remove members and hand on the lead; gives it back the moment ${esc(leaderName)} returns">⚑ sub-leader</span>` : ''}${m.me ? ' <i>(you)</i>' : ''}<span class="pstat ${m.pid ? 'on' : 'off'}"><span class="dot"></span>${m.pid ? 'Online' : 'Offline'}</span>${lead && !m.me ? `<span class="party-acts"><button type="button" data-act="partyLead" data-mid="${m.mid}" class="ghost tiny" title="Make them the leader">Make leader</button><button type="button" data-act="partyKick" data-mid="${m.mid}" class="ghost tiny warn" title="Remove them from the party">Remove</button></span>` : ''}</li>`).join('')}</ul>${lead && sub === me ? `<p class="setting-desc">While ${esc(leaderName)} is offline you are sub-leader: you can remove members or hand on the lead. It goes back to them the moment they return.</p>` : lead ? '<p class="setting-desc">Anyone in the party can invite; you lead, so you can also remove members or hand on the lead.</p>' : `<p class="setting-desc">Anyone in the party can invite. The leader removes members${sub ? ` (while ${esc(leaderName)} is offline, the sub-leader does)` : ''}.</p>`}</div>`;
    }
    // (1.87) looking for a party: yours to post (what for, and where: a road you know), and everyone else's
    const mineRow = r.players.find((x) => x.pid === me);
    const keepWhy = $('lfg-why') ? $('lfg-why').value : 'level', keepMap = $('lfg-map') ? $('lfg-map').value : (world.map && sharedRoad(world.map.id) ? world.map.id : '');
    const roads = ((world.player && world.player.visited) || []).filter((id) => sharedRoad(id) && id !== 'wishkeep');
    const lfgOthers = r.players.filter((x) => x.pid !== me && x.lfg);
    const lfgBox = `<div class="lfg-box"><h4>Looking for a party <small>shown over your head and here, for 15 minutes</small></h4>${mineRow && mineRow.lfg
      ? `<p class="lfg-mine">You are looking: <b>${esc(LFG_WHYS[mineRow.lfg.why] || 'Anything')}</b>${mineRow.lfg.map ? ` in ${esc(MAP_NAME(mineRow.lfg.map))}` : ''}. <button type="button" data-act="lfgOff" class="ghost tiny">Take it down</button></p>`
      : full ? '<p class="setting-desc">Your party is full.</p>'
      : `<p class="lfg-post"><label>For <select id="lfg-why">${Object.entries(LFG_WHYS).map(([k, v]) => `<option value="${k}"${k === keepWhy ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label> <label>in <select id="lfg-map"><option value="">anywhere</option>${roads.map((id) => `<option value="${id}"${id === keepMap ? ' selected' : ''}>${esc(MAP_NAME(id))}</option>`).join('')}</select></label> <button type="button" data-act="lfgPost" class="primary tiny">Post</button></p>`}${lfgOthers.length
      ? `<ul class="lfg-list">${lfgOthers.map((x) => `<li><b>${esc(x.name)}</b> <span>${esc(CLASSES[x.cls] ? CLASSES[x.cls].name : x.cls || '')} ${x.level || ''}</span> · ${esc(LFG_WHYS[x.lfg.why] || 'Anything')}${x.lfg.map ? ` in ${esc(MAP_NAME(x.lfg.map))}` : ''} <em>${x.lfg.mins ? `${x.lfg.mins} min ago` : 'just now'}</em>${x.party && x.party === myParty ? '' : x.party ? ` <button type="button" data-act="partyAsk" data-pid="${x.pid}" class="ghost tiny">Ask to join</button>` : full ? '' : ` <button type="button" data-act="partyInvite" data-pid="${x.pid}" class="ghost tiny">Invite</button>`}</li>`).join('')}</ul>`
      : '<p class="setting-desc">Nobody else is looking right now.</p>'}</div>`;
    playersPanel.innerHTML = `<h3>${esc(r.world)} · ${r.players.length} online</h3>${partyBox}${lfgBox}<table>${rows.join('')}</table>${top}` +
      `<p class="setting-desc">Everyone here shares Haven and the roads: on the same map you meet (up to ${FIELD_CAP} a channel). Right-click someone to wave or invite them. Bosses' rooms, rifts and delves are your party's own. Enter: chat.</p>` +
      (r.party ? `<button type="button" data-act="partyLeave" class="ghost">Leave the party</button>` : '') + ` <button type="button" data-act="close" class="ghost">Close <kbd>O</kbd></button>`;
  }
  playersPanel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !net) return;
    if (b.dataset.act === 'close') return closePlayers();
    if (b.dataset.act === 'lfgPost') return net.room.send({ t: 'cmd', cmd: { type: 'lfgPost', why: $('lfg-why') ? $('lfg-why').value : 'any', map: $('lfg-map') ? $('lfg-map').value : '' } }); // (1.87)
    net.room.send({ t: 'cmd', cmd: { type: b.dataset.act, pid: Number(b.dataset.pid) || 0, mid: Number(b.dataset.mid) || 0 } });
  });
  /**
   * (1.87) Ko Ko: "accidental meetings and sending party requests to those you meet is what makes the game fun".
   * Right-click someone you meet: who they are, and a wave, a party invite (or a request to join theirs), their gear.
   * Someone faint (an echo: this map, another channel) can be invited too; once in your party, Go to them.
   */
  function openHeroCard(ally, cx, cy) {
    if (mode !== 'play') return;
    const r = net && net.roster;
    const live = !ally.echo && world.allies ? world.allies().find((a) => a.pid === ally.pid) : null;
    const echo = ally.echo && net && net.echoes ? net.echoes.find((a) => a.pid === ally.pid) : null;
    const info = live || echo;
    if (!info) return;
    const row = r && r.players ? r.players.find((x) => x.pid === ally.pid) : null;
    const myParty = r && r.party ? r.party.id : 0;
    const mate = !!(row && myParty && row.party === myParty);
    const full = !!(r && r.party && r.party.everyone && r.party.everyone.length >= 4);
    const asked = (net && net.asked) || (net.asked = new Map());
    const recently = (asked.get(ally.pid) || 0) > performance.now() - 30000;
    let box = $('hero-card');
    if (!box) {
      box = document.createElement('div');
      box.id = 'hero-card';
      box.className = 'hidden';
      box.dataset.esc = '1';
      box.setAttribute('role', 'dialog');
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const pid = Number(box.dataset.pid);
        const act = b.dataset.act;
        if (act === 'wave') {
          world.command({ type: 'emote', id: 'wave' });
        } else if (act === 'mute') { // (2.18.0) stop seeing what they say (this computer only); again to hear them
          const nm = box.dataset.name;
          if (mutedNames.has(nm)) { mutedNames.delete(nm); hud.feedText(`You can see what ${nm} says again.`); } else { mutedNames.add(nm); hud.feedText(`Muted ${nm}: you will not see what they say. (Their card again to undo.)`); }
          storeMuted();
        } else if (act === 'report') { // (2.18.0) what for? (the card stays open with the four reasons)
          box.querySelector('.hc-btns').innerHTML = '<span class="hc-why">Report for:</span>' + [['abuse', 'Abusive chat'], ['spam', 'Spam'], ['cheating', 'Cheating'], ['name', 'Their name']].map(([k, t]) => `<button type="button" data-act="reportWhy" data-why="${k}" class="ghost">${t}</button>`).join('') + '<button type="button" data-act="close" class="ghost">Cancel</button>';
          return;
        } else if (act === 'reportWhy' && net && net.server) {
          net.room.send({ t: 'cmd', cmd: { type: 'report', pid, why: b.dataset.why } });
        } else if (net && net.server && ['partyInvite', 'partyAsk', 'inspect', 'joinMember'].includes(act)) {
          net.room.send({ t: 'cmd', cmd: { type: act, pid } });
          if (act === 'partyInvite' || act === 'partyAsk') {
            asked.set(pid, performance.now());
            hud.feedText(act === 'partyInvite' ? `Party invite sent to ${box.dataset.name}.` : `Asked to join ${box.dataset.name}'s party.`);
          }
        }
        box.classList.add('hidden');
      });
      document.addEventListener('pointerdown', (e) => { if (!box.classList.contains('hidden') && !box.contains(e.target)) box.classList.add('hidden'); }, true);
    }
    const clsName = CLASSES[info.cls] ? CLASSES[info.cls].name : info.cls || '';
    const where = echo ? `On this map, ${echo.ch ? `channel ${echo.ch}` : 'another channel'}` : mate ? 'In your party' : '';
    const btns = [];
    if (!echo) btns.push('<button type="button" data-act="wave" class="ghost">Wave</button>');
    if (net && net.server && !net.alone) {
      if (mate && echo) btns.push('<button type="button" data-act="joinMember" class="primary" title="Into their channel">Go to them</button>');
      else if (!mate && row && row.party && row.party !== myParty) btns.push(`<button type="button" data-act="partyAsk" class="primary"${recently ? ' disabled title="Asked: waiting for their answer"' : ' title="They are in a party: ask its leader to let you in"'}>Ask to join</button>`);
      else if (!mate && !full) btns.push(`<button type="button" data-act="partyInvite" class="primary"${recently ? ' disabled title="Invited: waiting for their answer"' : ''}>${myParty ? 'Invite to party' : 'Invite to a party'}</button>`);
      btns.push('<button type="button" data-act="inspect" class="ghost" title="Their gear, combat power and talents">Inspect</button>');
      // (2.18.0) for a server open to everyone: stop seeing someone, and tell the owner
      btns.push(`<button type="button" data-act="mute" class="ghost hc-quiet" title="${mutedNames.has(info.name) ? 'See what they say again' : 'Stop seeing what they say in chat (only for you)'}">${mutedNames.has(info.name) ? 'Unmute' : 'Mute'}</button>`);
      if (net.online) btns.push('<button type="button" data-act="report" class="ghost hc-quiet" title="Tell the server\'s owner: abusive chat, spam, cheating, or an offensive name">Report</button>');
    }
    box.dataset.pid = String(ally.pid);
    box.dataset.name = info.name || '';
    box.innerHTML = `<b class="hc-name">${esc(info.name || '')}</b>${row && row.title ? ` <span class="title-tag">${esc(row.title)}</span>` : ''}<div class="hc-sub">${esc(clsName)}${info.level ? ` · level ${esc(String(info.level))}` : ''}${where ? ` · ${esc(where)}` : ''}</div><div class="hc-btns">${btns.join('')}</div>`;
    box.classList.remove('hidden');
    // (2.18.0) the first card opened on a server world: what it is for, and Mute and Report (ui/tutorials.js neighbours)
    if (net && net.server && !net.alone && !echo && CONFIG.SYSTEM_TUTORIALS && lessonsOn && !tutSeenSet().has('neighbours')) later(300, () => { if (mode === 'play') teach('neighbours'); });
    const w = box.offsetWidth || 220, h = box.offsetHeight || 90;
    box.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - w - 8, cx + 14)))}px`;
    box.style.top = `${Math.round(Math.max(8, Math.min(innerHeight - h - 8, cy - h / 2)))}px`;
    sfx.ui();
  }
  /** (1.87) Something happening on a shared road you could walk into: Go there (by the Waygate's rules) or not now. */
  function eventCall(msg) {
    if (mode !== 'play' || !net || net.alone) return;
    let box = $('event-call');
    if (!box) {
      box = document.createElement('div');
      box.id = 'event-call';
      box.className = 'hidden';
      box.dataset.esc = '1';
      box.setAttribute('role', 'status');
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.act === 'go' && world.map && world.map.id !== box.dataset.go) applyNow({ type: 'travel', to: box.dataset.go });
        box.classList.add('hidden');
      });
    }
    box.dataset.map = msg.map;
    // (1.92) the Waygate reaches towns only: the call takes you to the town of the map's region, and you walk from there
    const tn = regionTown(msg.map), known = world.player && (tn === 'town' || (world.player.visited || []).includes(tn));
    box.dataset.go = tn;
    box.innerHTML = `<p>${esc(msg.text)}</p><div class="ec-btns">${known ? (world.map && world.map.id === tn ? `<span class="ec-far">It is a walk from here.</span>` : `<button type="button" data-act="go" class="primary">Go to ${esc(MAPS[tn].name)}</button>`) : `<span class="ec-far">You have not found ${esc(MAPS[tn].name)} yet.</span>`}<button type="button" data-act="no" class="ghost">Not now</button></div>`;
    box.classList.remove('hidden');
    chatLine(msg.text, true);
    sfx.ui();
    clearTimeout(box._t);
    box._t = setTimeout(() => box.classList.add('hidden'), 25000);
  }
  /** (1.87) A party invite, answered on the spot: Join or No (it waits in the players list too, for 30 seconds here). */
  function inviteCard(msg) {
    let box = $('invite-card');
    if (!box) {
      box = document.createElement('div');
      box.id = 'invite-card';
      box.className = 'hidden';
      box.dataset.esc = '1';
      box.setAttribute('role', 'alertdialog');
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || !net) return;
        const pid = Number(box.dataset.pid);
        if (b.dataset.act === 'yes') net.room.send({ t: 'cmd', cmd: { type: 'partyAccept', pid } });
        else net.room.send({ t: 'cmd', cmd: { type: 'partyDecline', pid } });
        box.classList.add('hidden');
      });
    }
    const row = net && net.roster && net.roster.players ? net.roster.players.find((x) => x.pid === msg.pid) : null;
    const cn = row && CLASSES[row.cls] ? `${CLASSES[row.cls].name} ${row.level || ''}` : '';
    box.dataset.pid = String(msg.pid);
    box.innerHTML = `<p><b>${esc(msg.name || 'Someone')}</b>${cn ? ` <span class="ic-sub">${esc(cn)}</span>` : ''} invites you to their party.</p><div class="ic-btns"><button type="button" data-act="yes" class="primary">Join</button><button type="button" data-act="no" class="ghost">No</button></div>`;
    box.classList.remove('hidden');
    clearTimeout(box._t);
    box._t = setTimeout(() => box.classList.add('hidden'), 30000);
  }
  /** (0.62) Another player's gear, combat power and talents, from the server. */
  function showInspect(msg) {
    let box = $('inspect-panel');
    if (!box) {
      box = document.createElement('div');
      box.id = 'inspect-panel';
      box.className = 'hidden';
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        if (e.target.closest('[data-act="close"]')) {
          box.classList.add('hidden');
          tooltip.hide();
        }
      });
    }
    if (msg.gone || !msg.who) {
      box.innerHTML = '<p>They are not here any more.</p><button type="button" data-act="close" class="ghost">Close</button>';
      box.classList.remove('hidden');
      return;
    }
    const w = msg.who;
    const spec = w.spec && SPECS[w.spec];
    const tree = spec ? spec.talents : [];
    const picked = tree.filter((t) => w.talents && w.talents[t.id] > 0);
    const rows = { minor: 'Minor', major: 'Major', capstone: 'Capstone' };
    const talents = picked.length
      ? Object.keys(rows).map((row) => {
          const ts = picked.filter((t) => t.row === row);
          return ts.length ? `<div class="insp-row"><span class="insp-rowname">${rows[row]}</span>${ts.map((t) => `<span class="insp-tal" title="${esc(typeof t.desc === 'function' ? t.desc(w.talents[t.id]) : t.desc)}">${esc(t.name)} <b>${w.talents[t.id]}/${t.max}</b></span>`).join('')}</div>` : '';
        }).join('')
      : '<p class="setting-desc">No talents taken yet.</p>';
    box.innerHTML = `<div class="insp-head"><div><h3>${esc(w.name)}${w.title ? ` <span class="title-tag">${esc(w.title)}</span>` : ''}</h3>
      <div class="setting-desc">${esc(CLASSES[w.cls] ? CLASSES[w.cls].name : w.cls)}${spec ? ` · ${esc(spec.name)}` : ''} · level ${w.level}${w.rebirths ? ` · reborn ${w.rebirths}×` : ''}${w.breach ? ` · Breach level ${w.breach} sealed` : ''}</div></div>
      <div class="insp-cp"><b>${Math.round(w.cp).toLocaleString()}</b><span>Combat power</span><small>Might ${Math.round(w.might).toLocaleString()} · Resolve ${Math.round(w.resolve).toLocaleString()}</small></div></div>
      <h4>Gear</h4><div class="insp-gear"></div><h4>Talents</h4>${talents}
      <button type="button" data-act="close" class="ghost">Close</button>`;
    const gear = box.querySelector('.insp-gear');
    for (const slot of [...SLOTS, 'keepsake']) {
      const it = slot === 'keepsake' ? w.keepsake : w.equipped[slot];
      if (slot === 'keepsake' && !it) continue;
      const cell = itemCell(tooltip, it || null, {});
      const wrap = document.createElement('div');
      wrap.className = 'insp-slot';
      wrap.appendChild(cell);
      const lab = document.createElement('span');
      lab.textContent = slot === 'keepsake' ? 'Keepsake' : SLOT_NAMES[slot];
      wrap.appendChild(lab);
      gear.appendChild(wrap);
    }
    box.classList.remove('hidden');
  }
  function closePlayers() {
    playersOpen = false;
    playersPanel.classList.add('hidden');
  }
  function togglePlayers() {
    playersOpen = !playersOpen;
    playersPanel.classList.toggle('hidden', !playersOpen);
    if (playersOpen) renderPlayers();
    if (playersOpen && !settings.knowsPlayers) {
      settings.knowsPlayers = true; // (0.75.4) they have found it: no more reminders
      storeSettings(settings);
    }
  }

  /**
   * (0.75.4) A check in the middle of the screen before something that cannot be taken back. Its button
   * ignores clicks for a moment after it opens, so a double-click on what opened it does not go through.
   */
  // (1.14) Hits in a row, big at the right while they keep coming: it pops with every hit, climbs through colours
  // (white, gold, ember, crimson, violet at 25, 100, 300, 1000), counts the kills among them, and starts again after
  // three seconds without a hit.
  let comboN = 0, comboKills = 0, comboUntil = 0, comboTimer = null, comboTier = 0;
  function comboHit(kill) {
    const el = $('combo');
    if (!el) return;
    const now = performance.now();
    if (now > comboUntil) { comboN = 0; comboKills = 0; comboTier = 0; }
    if (kill) comboKills++;
    else comboN++;
    comboUntil = now + 3000;
    el.firstChild.textContent = comboN;
    el.querySelector('i').textContent = comboKills ? `${comboKills} kill${comboKills === 1 ? '' : 's'}` : '';
    const tier = comboN >= 1000 ? 4 : comboN >= 300 ? 3 : comboN >= 100 ? 2 : comboN >= 25 ? 1 : 0;
    el.dataset.tier = tier;
    el.classList.toggle('hidden', comboN < 3);
    if (!kill) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    if (tier > comboTier) { comboTier = tier; el.classList.remove('rank'); void el.offsetWidth; el.classList.add('rank'); }
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  function confirmModal({ title, html, ok = 'Confirm', cancel = 'Cancel', onOk, arm = 450, extra = null, okClass = 'primary' }) {
    let box = $('confirm-modal');
    if (!box) {
      box = document.createElement('div');
      box.id = 'confirm-modal';
      box.className = 'hidden';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      document.body.appendChild(box);
    }
    box.innerHTML = `<div class="cm-card"><h3>${esc(title)}</h3><div class="cm-body">${html}</div><div class="cm-btns"><button type="button" class="ghost" data-act="no">${esc(cancel)} <kbd>Esc</kbd></button>${extra ? `<button type="button" class="${okClass === 'primary' ? 'ghost' : 'primary'}" data-act="extra">${esc(extra.label)}</button>` : ''}<button type="button" class="${okClass}" data-act="yes" disabled>${esc(ok)}</button></div></div>`;
    box.classList.remove('hidden');
    tooltip.hide();
    const yes = box.querySelector('[data-act="yes"]');
    const shownAt = performance.now();
    box.querySelector('[data-act="no"]').focus(); // (1.13.8) a stray Enter or Space cancels, never confirms
    setTimeout(() => (yes.disabled = false), arm); // (1.13.8) longer for what can't be undone
    box.onclick = (e) => {
      const b = e.target.closest('button');
      if (e.target === box || (b && b.dataset.act === 'no')) return closeConfirm();
      if (b && b.dataset.act === 'extra' && extra && performance.now() - shownAt > 300) { closeConfirm(); return extra.run(); }
      if (b && b.dataset.act === 'yes' && !b.disabled) {
        closeConfirm();
        onOk();
      }
    };
  }
  function closeConfirm() {
    const box = $('confirm-modal');
    if (box) box.classList.add('hidden');
  }

  // (1.86) Ko Ko: "i need feedback on where we could improve ... from other real players". The playtest's Feedback
  // button: what kind (a bug, something confusing, an idea, something loved) and a few words. The server adds where the
  // hero is and how far along; the game adds the frame rate, the screen and the quest followed. Saved on the server
  // (feedback.jsonl) for Ko Ko to read.
  const FEEDBACK_KINDS = [['bug', 'A bug'], ['confusing', 'Confusing'], ['idea', 'An idea'], ['loved', 'Loved it']];
  function feedbackSay(t) { const el = $('fb-say'); if (el) el.textContent = t; }
  // (1.103) Ko Ko: "can you also allow player feedbacks to include photos or screen recoding?" Up to four files with a
  // feedback: a screenshot of the game as it is now, a picture or clip picked or pasted, a 20-second recording of this
  // tab. A picture is made small here (ui/feedbackfiles.js); the server gives a ticket over the game's own connection
  // and takes each file on it (game-server/uploads.mjs); the feedback names the files it sent.
  let fbState = null; // what the window holds while it is closed for a recording: { kind, text, files }
  let fbTicketWait = null; // the ticket the server is asked for, as it answers
  let fbBusy = false;
  function openFeedback(keep = null) {
    if (!net || !net.server) return;
    const S = keep || { kind: 'bug', text: '', files: [] };
    fbState = S;
    confirmModal({
      title: 'Send feedback',
      html: `<p class="fb-lead">What happened, or what would make it better? Where you are and your level are sent with it.</p><div class="fb-kinds" role="radiogroup" aria-label="What kind">${FEEDBACK_KINDS.map(([k, l]) => `<button type="button" class="fb-kind${k === S.kind ? ' on' : ''}" role="radio" aria-checked="${k === S.kind}" data-kind="${k}">${l}</button>`).join('')}</div><textarea id="fb-text" maxlength="1200" rows="5" placeholder="A few words is plenty."></textarea>`
        + `<div class="fb-files"><div id="fb-thumbs" class="fb-thumbs"></div><div class="fb-add"><button type="button" class="ghost tiny" data-add="shot">Add a screenshot of the game</button><button type="button" class="ghost tiny" data-add="file">Add a picture or clip</button><button type="button" class="ghost tiny" data-add="rec">Record ${FB_FILES.secs} seconds</button><input type="file" id="fb-pick" accept="image/png,image/jpeg,image/webp,video/webm,video/mp4" multiple hidden></div>`
        + `<p class="fb-note">You can also paste a screenshot here (Ctrl+V). Up to ${FB_FILES.max} files; only the game's maker sees them.</p></div><div id="fb-say" class="fb-say" role="status"></div>`,
      ok: 'Send',
      arm: 300,
      onOk: () => {},
    });
    const box = $('confirm-modal');
    box.querySelectorAll('.fb-kind').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      S.kind = b.dataset.kind;
      box.querySelectorAll('.fb-kind').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
    }));
    const ta = $('fb-text');
    ta.value = S.text || '';
    ta.addEventListener('input', () => { S.text = ta.value; });
    setTimeout(() => ta && ta.focus(), 50);
    // the files: a thumbnail each, with a way to take it out again
    const thumbs = () => {
      const el = $('fb-thumbs');
      if (!el) return;
      el.innerHTML = '';
      S.files.forEach((f, i) => {
        const d = document.createElement('div');
        d.className = 'fb-thumb ' + f.kind;
        if (f.kind === 'image') { const im = document.createElement('img'); im.alt = ''; im.src = f.url; d.appendChild(im); }
        else { const v = document.createElement('video'); v.src = f.url; v.muted = true; v.preload = 'metadata'; d.appendChild(v); const tag = document.createElement('span'); tag.className = 'fb-clip'; tag.textContent = 'Clip'; d.appendChild(tag); }
        const sz = document.createElement('small'); sz.textContent = sizeText(f.blob.size); d.appendChild(sz);
        const x = document.createElement('button'); x.type = 'button'; x.className = 'fb-x'; x.setAttribute('aria-label', 'Remove this file'); x.textContent = '×';
        x.addEventListener('click', (e) => { e.stopPropagation(); URL.revokeObjectURL(f.url); S.files.splice(i, 1); thumbs(); });
        d.appendChild(x);
        el.appendChild(d);
      });
      box.querySelectorAll('[data-add]').forEach((b) => (b.disabled = S.files.length >= FB_FILES.max));
    };
    const addBlob = async (blob, name = '') => {
      if (S.files.length >= FB_FILES.max) return feedbackSay(`${FB_FILES.max} files at most.`);
      try {
        if (/^image\//.test(blob.type)) { const small = await shrinkImage(blob); S.files.push({ kind: 'image', blob: small, url: URL.createObjectURL(small) }); }
        else if (/^video\/(webm|mp4)$/.test(blob.type)) {
          if (blob.size > FB_FILES.video) return feedbackSay(`That clip is ${sizeText(blob.size)}: ${sizeText(FB_FILES.video)} at most. A shorter one will do.`);
          S.files.push({ kind: 'video', blob, url: URL.createObjectURL(blob) });
        } else return feedbackSay(`${name ? name + ': ' : ''}only pictures (PNG, JPEG, WebP) and clips (WebM, MP4).`);
        feedbackSay('');
        thumbs();
      } catch (err) { feedbackSay(/too large/.test((err && err.message) || '') ? err.message : `${name ? name + ': ' : ''}that is not a picture the game can read (PNG, JPEG or WebP).`); }
    };
    thumbs();
    const pick = $('fb-pick');
    pick.addEventListener('change', async () => { for (const f of [...pick.files].slice(0, FB_FILES.max)) await addBlob(f, f.name); pick.value = ''; });
    pick.addEventListener('click', (e) => e.stopPropagation());
    box.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (fbBusy) return;
      if (b.dataset.add === 'file') return pick.click();
      if (b.dataset.add === 'shot') {
        // the game as it is behind this window (the 3D view; for the bars and buttons too, paste a screenshot)
        const blob = await renderer.shot();
        if (!blob) return feedbackSay('The screenshot could not be taken. You can paste one instead (Ctrl+V).');
        return addBlob(blob);
      }
      // a recording: this window steps aside so the game can be played, and comes back with the clip
      S.text = ta.value;
      closeConfirm();
      let R = null;
      const pill = recPill();
      try {
        R = await recordClip({ canvas: renderer.renderer.domElement, onTick: (s, of) => pill.tick(s, of) });
        pill.onStop = () => R.stop();
        pill.show(R.how);
        const { blob } = await R.done;
        pill.hide();
        openFeedback(S);
        await addBlob(blob);
      } catch (err) {
        pill.hide();
        openFeedback(S);
        feedbackSay((err && err.message) || 'The recording failed.');
      }
    }));
    box.addEventListener('paste', fbPaste);
    const yes = box.querySelector('[data-act="yes"]');
    // the modal closes itself on Send: here it stays open until the server says it has it
    yes.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (fbBusy) return;
      const text = (ta.value || '').trim();
      if (text.length < 3) return feedbackSay('Write a few words first.');
      const q = hud.trailQuests && hud.trailQuests[0];
      const ids = [];
      let missed = '';
      if (S.files.length) {
        fbBusy = true;
        feedbackSay('Sending the files...');
        const T = await new Promise((res) => { fbTicketWait = res; net.room.send({ t: 'feedbackTicket' }); setTimeout(() => { if (fbTicketWait === res) { fbTicketWait = null; res({ ok: false, why: 'The server did not answer about the files.' }); } }, 8000); });
        if (T.ok && T.ticket) {
          for (let i = 0; i < S.files.length; i++) {
            feedbackSay(`Sending file ${i + 1} of ${S.files.length}...`);
            const r = await uploadFile(net.base, T.ticket, S.files[i].blob);
            if (r.ok) ids.push(r.id); else missed = r.why;
          }
        } else missed = T.why || 'The files could not be sent.';
        fbBusy = false;
      }
      fbState = Object.assign(S, { missed: missed ? `${S.files.length - ids.length} of ${S.files.length} file${S.files.length === 1 ? '' : 's'} did not go: ${missed}` : '' });
      net.room.send({ t: 'feedback', kind: S.kind, text, files: ids, ctx: { fps: Math.round(fbFps), w: innerWidth, h: innerHeight, gfx: gfx.level, ua: navigator.userAgent, quest: q || '' } });
      feedbackSay('Sending...');
    }, true);
  }
  /** A screenshot pasted into the Feedback window (Win+Shift+S, then Ctrl+V). */
  function fbPaste(e) {
    const items = e.clipboardData ? [...e.clipboardData.items] : [];
    const img = items.find((it) => it.kind === 'file' && /^image\//.test(it.type));
    if (!img || !fbState || !$('fb-text') || $('confirm-modal').classList.contains('hidden')) return;
    e.preventDefault();
    const blob = img.getAsFile();
    if (!blob) return;
    (async () => {
      if (fbState.files.length >= FB_FILES.max) return feedbackSay(`${FB_FILES.max} files at most.`);
      try { const small = await shrinkImage(blob); fbState.files.push({ kind: 'image', blob: small, url: URL.createObjectURL(small) }); const S = fbState; S.text = ($('fb-text') || {}).value || S.text; openFeedback(S); }
      catch (err) { feedbackSay((err && err.message) || 'That picture could not be read.'); }
    })();
  }
  /** The little bar while a recording runs: how long, and Stop. */
  function recPill() {
    let el = $('fb-rec');
    if (!el) { el = document.createElement('div'); el.id = 'fb-rec'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const P = {
      onStop: null,
      show(how) { el.innerHTML = `<i></i><span><b>Recording</b> <span id="fb-rec-t">0:00</span>${how === 'game' ? ' · the game view only' : ''}</span><button type="button" class="ghost tiny">Stop and attach</button>`; el.classList.add('on'); el.querySelector('button').addEventListener('click', () => P.onStop && P.onStop()); },
      tick(s, of) { const t = $('fb-rec-t'); if (t) t.textContent = `0:${String(Math.floor(s)).padStart(2, '0')} of 0:${String(of).padStart(2, '0')}`; },
      hide() { el.classList.remove('on'); },
    };
    return P;
  }

  /** (1.9.53) Keep going's countdown to the next Night, with a button to stop it (n 0: take it away). */
  let autoNightTimer = null;
  function autoNightCount(n, secs = 8) {
    clearInterval(autoNightTimer);
    let el = $('auto-night-count');
    if (!n) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'auto-night-count';
      el.innerHTML = '<span></span><button type="button" class="ghost tiny">Stop</button>';
      el.querySelector('button').addEventListener('click', () => { applyNow({ type: 'keepAutoNight', halt: true }); autoNightCount(0); });
      document.body.appendChild(el);
    }
    const end = performance.now() + secs * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      el.querySelector('span').innerHTML = `Keep going: <b>Night ${n}</b> in ${left} s`;
      if (left <= 0) autoNightCount(0);
    };
    tick();
    autoNightTimer = setInterval(tick, 250);
  }

  /** (1.9.50) The pause menu's two pages: the short menu, and every setting in sections. */
  let pauseIn = 'main';
  function pauseView(v) {
    pauseIn = v;
    document.querySelector('#pause .pause-main').classList.toggle('hidden', v !== 'main');
    const st = document.querySelector('#pause .pause-settings');
    st.classList.toggle('hidden', v !== 'settings');
    if (v === 'settings') { st.scrollTop = 0; renderAimSkills(); }
  }

  /** (1.9.23) Help: every key in one place, for keys nobody would guess (X, M, G, O...). Opened with ? or its button. */
  function toggleHelp(force) {
    const el = $('help-panel');
    const open = force != null ? force : el.classList.contains('hidden');
    el.classList.toggle('hidden', !open);
    if (!open) return; // (1.11.2) built each time it opens: what it says follows the story (the Loom)
    const row = (keys, what) => `<div class="hp-row"><span class="hp-keys">${keys.split(' | ').map((k) => k.split(' + ').map((x) => `<kbd>${x}</kbd>`).join(' + ')).join(' or ')}</span><span>${what}</span></div>`;
    el.innerHTML = `<div class="hp-top"><b>Controls</b><span class="hp-shift setting-desc">Hold <kbd>Shift</kbd> for the details</span><button type="button" class="tiny" id="help-tuts" title="Play any tutorial again">Tutorials</button><button type="button" class="ghost tiny" id="help-close">Close <kbd>Esc</kbd></button></div>
      <p class="hp-sizes setting-desc">Every class, skill and boss is on <a href="https://afterwish.stunnedgames.net/wiki/" target="_blank" rel="noopener">the wiki</a>, written from the game itself.</p>
      <p class="hp-sizes setting-desc">Text or buttons too small? <b>Esc</b> → Settings → Display: <b>Interface size</b> and <b>Text size</b>.</p>
      <div class="hp-cols"><div>
        <div class="hp-head">Moving and fighting</div>
        ${row('Right-click', 'Move; on an enemy, attack; on a person or a sign, talk or read')}
        ${row('Shift + Click', 'Attack-move: walk there, fighting anything on the way')}
        ${row('&#96;', 'Stop')}
        ${row('Q W E R', 'Your quick skills (some you hold to aim, and let go to cast)')}
        ${row('A S D F · Z X C | T', 'Further skills as you unlock them; T is your ultimate')}
        ${row('Space', 'Parry: just as a blow lands')}
        ${row('G | H', 'Borrowed masteries, when you have them')}
        ${row('V', 'Dimension Step, once its gauge is full · in a world event, hold it: the Surge (its own bar)')}
        ${row('1', 'Drink a potion')}
        ${row('2', 'Drink a mana potion')}
        ${row('Ctrl | Caps Lock', 'Walk or run')}
      </div><div>
        <div class="hp-head">Menus</div>
        ${row('Tab | I', 'Inventory (Gear, Eternal, the Loom, Cosmetics)')}
        ${row('L', 'Skills and stats')}
        ${row('H', 'Guide: what to do next for your level')}
        ${row('J', 'Journal')}
        ${row('B', 'Ex Voto (the bestiary)')}
        ${row('U', 'Your subclass\'s collection (the Roost for a Sharpshooter)')}
        ${row('F', 'Use whatever is nearby when F has no available skill; or right-click it')}
        ${row('Esc | P', 'Menu and settings')}
        <div class="hp-head">With other people</div>
        ${row('Shift+X', 'Emotes and stickers (then 1 to 0 picks an emote)')}
        ${row('Enter', 'Chat (online)')}
        ${row('K', 'The Boss Hall (daily and weekly bosses)')}
        ${row('O', 'Who is playing (online)')}
        <div class="hp-head">Handy</div>
        ${row('M', 'The map: where you are and every map around you')}
        ${row('Shift', 'Hold over an item for its full details')}
        ${row('?', 'This list')}
      </div></div>
      <div class="hp-head">Forgot a word?</div>
      <div class="hp-notes"><p><b>Tempo</b> (the diamonds over your skill bar): different skills one after another, each within ${FLOW.tempoFor} seconds of the last, make your skills ${Math.round(FLOW.tempoPer * 100)}% stronger a beat, up to ${FLOW.tempoMax} beats. Every other word (marks, the words over an enemy's health bar, every class's passives) is in the <button type="button" class="ghost tiny" id="help-glossary2">Glossary</button> (also in the menu, <kbd>Esc</kbd>).</p></div>
      <div class="hp-head">Out in the world</div>
      <div class="hp-notes">
        <p><b>Brush.</b> Walk well inside a thicket to hide from ordinary enemies and lose pursuers. Bosses can still see you. You won't automatically attack from brush; striking reveals you for two seconds.</p>
        <p><b>Levelling up.</b> In the field, a level-up releases a screen-wide burst: ordinary enemies fall, elites are hurt, and bosses are unaffected. Your health and mana refill.</p>
        <p><b>Travel.</b> Use a Waygate or waystone to travel to a map you've walked into. Walk to an undiscovered map first.</p>
        <p><b>Names and parties.</b> Online character names must be unique, ignoring capitals. A hero still named after its class can use its Name Change Token once at Ines, Keeper of the Rolls in Haven. Logging out leaves your party.</p>
      </div>
      <div class="hp-head">How drops work</div>
      <div class="hp-notes x-simple"><p><b>Boss streak:</b> beat tier bosses without being knocked out, and more Ore drops (gear comes from bosses, quests, crafting and shops). <b>Eternal gear:</b> only the Granted in Caelum drop it, and each kill without one makes the next likelier.</p></div>
      <div class="hp-notes x-detail">
        <p><b>Boss streak.</b> Once The Unmade has fallen, every boss you beat without being knocked out adds <b>+${Math.round(CONFIG.STREAK_LOOT * 100)}%</b> Ore drops, up to <b>+${Math.round(CONFIG.STREAK_MAX * CONFIG.STREAK_LOOT * 100)}%</b>. It counts for ordinary gear, from Common up to <b>Immortal</b>. It does not change Eternal gear. A knock-out ends the streak, except in <b>Nightmare</b>: there you're meant to push your limits, so you keep every stack.</p>
        <p><b>Eternal gear.</b> Only a Granted drops it, at its own chance. Every Granted kill without one adds <b>+${Math.round(ETERNAL.pity * 100)}%</b> to the next roll, until one drops. Being knocked out never takes that away.</p>
      </div>
      ${world.player.loom && world.player.loom.open ? `<div class="hp-head">The Loom</div>
      <div class="hp-notes x-simple"><p>Weave <b>Threads</b> onto your skills (the Loom, in your Inventory) and unravel spares into <b>Skeins</b>. Skeins make Dimension Step longer. The same thread on two or four skills is a <b>Pattern</b>: a bonus to everything. Three spare threads <b>mend</b> into a better one.</p></div>
      <div class="hp-notes x-detail">
        <p><b>Threads</b> drop in the Pale Keep, the Drowned Archive and the Seam, from every boss there, and now and then from Nightmare bosses. Weave them onto Q, W, E and R in the Loom (your Inventory). Unravel the ones you don't need for <b>Skeins</b>.</p>
        <p><b>Dimension Step</b> grows longer with Skeins: each level is more seconds of your measured boss damage in one Step. The story raises how far it can go (20, 50, then 75).</p>
        <p><b>Patterns.</b> The same kind of thread on two skills gives a small bonus to everything; on all four, a bigger one. An Eternal thread's second kind counts too. Green in the Loom means on.</p>
        <p><b>Mending</b> (after Act III's Patterns quest): three spare threads of one rarity, and Skeins, make one random thread of the next rarity, up to Immortal. From Act IV's <i>The Fourth Thread</i>, three Immortals and 2,000 Skeins make an <b>Eternal</b>.</p>
      </div>` : ''}`;
    $('help-close').addEventListener('click', () => toggleHelp(false));
    $('help-tuts').addEventListener('click', () => { toggleHelp(false); openTutorials(); }); // (2.6.3)
    { const g2 = $('help-glossary2'); if (g2) g2.addEventListener('click', () => { toggleHelp(false); toggleGlossary(true); }); } // (1.74.15)
  }

  /**
   * (0.75.4) Escape closes the pop-up on top first (a check, a player's gear, the players list, augment
   * priority), and only then pauses or leaves a screen. True if it closed one.
   */
  function closeTopOverlay() {
    const open = (id) => $(id) && !$(id).classList.contains('hidden');
    if (open('confirm-modal')) return closeConfirm(), true;
    if (open('rank-table')) return $('rank-table').classList.add('hidden'), true; // (1.21.2)
    // (1.21.2) and any pop-up that says it closes on Esc (data-esc), the newest first
    const escs = [...document.querySelectorAll('[data-esc]:not(.hidden)')].filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed');
    if (escs.length) { escs[escs.length - 1].classList.add('hidden'); return true; }
    if (open('emote-wheel')) return toggleEmoteWheel(false), true; // (1.9)
    if (open('help-panel')) return toggleHelp(false), true; // (1.9.23)
    if (open('rank-panel')) return rankings.toggle(false), true; // (2.20.0)
    if (open('inspect-panel')) {
      $('inspect-panel').classList.add('hidden');
      tooltip.hide();
      return true;
    }
    if (open('augpri')) return $('augpri').classList.add('hidden'), true;
    if (playersOpen) return closePlayers(), true;
    return false;
  }
  document.addEventListener('keydown', (e) => {
    if (!net || !net.server || mode !== 'play') return;
    if (net.alone) return; // (0.57.1) playing alone: no chat, no players panel
    const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    if (typing) return;
    if (e.key === 'Enter' && world.mode === 'arena' && world.wave && world.wave.phase === 'intermission') return; // (0.59) in the Ring, Enter starts the next wave
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      openChat();
    } else if ((e.key === 'k' || e.key === 'K') && !e.repeat && !world.trial) {
      e.preventDefault(); // (level 200) the Boss Hall
      e.stopPropagation();
      if ($('boss-hall') && !$('boss-hall').classList.contains('hidden')) $('boss-hall').classList.add('hidden'); else showBossHall();
    } else if ((e.key === 'o' || e.key === 'O') && !e.repeat) {
      e.preventDefault();
      e.stopPropagation();
      togglePlayers();
    }
  }, true);
  $('mp-name').addEventListener('keydown', (e) => e.stopPropagation());
  // (1.9.31) the name on the title (signed in): the same one the Play online page has, kept as you type
  $('title-hero-name').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') $('btn-online').click();
  });
  $('title-hero-name').value = settings.name || '';
  $('title-hero-name').addEventListener('input', () => {
    const n = $('title-hero-name').value.trim().slice(0, 16);
    if (!n) return;
    settings.name = n;
    $('mp-name').value = n;
    storeSettings(settings);
  });
  $('mp-name').addEventListener('input', () => { const n = $('mp-name').value.trim().slice(0, 16); if (n) $('title-hero-name').value = n; });
  $('room-badge').addEventListener('click', async (e) => {
    if (!net || e.target.closest('.rb-names')) return; // (1.12.10) the Names chip has its own click
    if (net.server) return togglePlayers(); // (0.55) the server world has no code to share: show who is on
    try {
      await navigator.clipboard.writeText(net.code);
      hud.feedText(`Room code ${net.code} copied`);
    } catch (err) {
      hud.feedText(`Room code: ${net.code}`);
    }
  });
  // Ctrl + W ranks up W (as in League), but in Chrome it also closes the tab and a page
  // cannot stop that. So once you are in the game, leaving asks first.
  window.addEventListener('beforeunload', (e) => {
    if (mode === 'title' || stale || leaving) return;
    e.preventDefault();
    e.returnValue = '';
  });
  window.addEventListener('pagehide', () => {
    if (net) net.room.close();
  });

  /**
   * Quest shortcut in a conversation. n = 1..9 presses that quest's button; null does the
   * most useful thing: hand in a finished quest first, else accept the next one, else close.
   */
  function quickQuest(n) {
    const btns = [...document.querySelectorAll('#talk-quests .quest button.primary:not([disabled]):not(.no-quick)')]; // (0.80) never a spend or a Tide by G
    if (n) {
      const b = btns.find((x) => Number(x.dataset.key) === n);
      if (!b) return false;
      b.click();
      return true;
    }
    const ready = btns.find((x) => x.closest('.quest').classList.contains('ready'));
    const b = ready || btns[0];
    if (b) b.click();
    else setMode('play');
    return true;
  }

  /** Right-clicked anything interactable (world.interactables): walk to it, and use it on arrival (see the frame loop). */
  function walkToInteract(o) {
    const p = world.player;
    const d = Math.hypot(p.x - o.x, p.z - o.z) || 1;
    const stand = o.r + 1.1;
    pendingTalk = { id: o.id, until: performance.now() + Math.max(9000, d * 450) }; // (2.12.2) a long walk is waited out too
    if (d <= o.r + (o.reach ?? CONFIG.INTERACT_RANGE) - 0.2) return; // already close enough
    world.command({ type: 'move', x: o.x + ((p.x - o.x) / d) * stand, z: o.z + ((p.z - o.z) / d) * stand });
  }

  const actions = {
    heroCard: (ally, x, y) => openHeroCard(ally, x, y), // (1.87) right-click someone you meet
    emoteWheel: () => toggleEmoteWheel(), // (1.9)
    help: () => toggleHelp(), // (1.9.23)
    walkToInteract,
    practiceDummy: () => practiceDummy(), // (1.74.26) N in the Practice Yard
    /** (1.18) Right-click a companion: a pat (yours gains a little bond, now and then; one resting in the Wishkeep just likes it). */
    patPet(pet) {
      if (mode !== 'play') return;
      if (pet.key === 'me') applyNow({ type: 'petPat' });
      else renderer.petReact('heart', pet.key);
      sfx.ui();
    },
    cancelInteract() {
      pendingTalk = null;
    },
    /** G: talk to the person, or read the sign, you are standing next to. */
    /** G: in a conversation, do the obvious thing (hand in, else accept); on a sign, step away. */
    interact(target = null) {
      if (mode === 'talk') return quickQuest(null);
      if (mode === 'read') return setMode('play');
      if (mode !== 'play') return;
      pendingTalk = null;
      const near = target || world.interactable();
      if (!near) return;
      if (!opening.mayTalk(near)) {
        // (1.73) in the opening, only Wren, at her turn; (1.74.26) and it says so (Ko Ko: "i couldn't interact as it was
        // the tutorial. I didn't even notice")
        hud.float(renderer, near.x, 2.6, near.z, 'After the opening', 'word warn');
        return;
      }
      world.command({ type: 'stop' });
      sfx.ui();
      if (near.kind === 'pool') { applyNow({ type: 'fish' }); return; } // (1.66) cast, or hook
      if (near.kind === 'glasschest') {
        applyNow({ type: 'takeChest' }); // (1.17) the cursed chest: picked up, not talked to
        return;
      }
      if (near.kind === 'board' && near.id === 'anvil') { setMode('anvil'); return; } // (2.5.2) the anvil: its own window
      if (near.kind === 'sign') {
        reading = near.id;
        applyNow({ type: 'readSign', id: near.id });
        setMode('read');
      } else {
        // People, the board, an altar, the merchant: everything else opens the talk panel (renderTalk picks the view).
        // (14 Dec) a quest handed in here with a scene of its own: the scene first, then their panel
        if (near.kind === 'npc' && readyScene(near.id, () => { talkTo = near.id; talkNote = ''; setMode('talk'); })) return;
        talkTo = near.id;
        talkNote = '';
        setMode('talk');
        if (near.kind === 'npc') speak(near.id, 'greet', 1); // (0.99) they greet you out loud
      }
    },
    toggleJournal() {
      if (mode === 'play') setMode('journal');
      else if (mode === 'journal') setMode('play');
      else return;
      sfx.ui();
    },
    toggleAuction() { // (2.5.3) from the HUD, in any town
      if (mode === 'auction') { setMode('play'); return; }
      if (mode !== 'play') return;
      if (!world.map || !isTownMap(world.map.id)) { hud.hint('The Auction House opens in any town.', 3); sfx.denied(); return; }
      setMode('auction');
      sfx.ui();
    },
    toggleCashShop() { // (2.6.5) from the HUD and the Cosmetics tab, anywhere in the world
      if (mode === 'cashshop') { setMode('play'); return; }
      if (mode === 'gear') setMode('play');
      if (mode !== 'play') return;
      setMode('cashshop');
      sfx.ui();
    },
    toggleGuide() { // (2.5.1)
      if (mode === 'play' || mode === 'journal') setMode('guide');
      else if (mode === 'guide') setMode('play');
      else return;
      sfx.ui();
    },
    toggleCasebook() {
      if (mode === 'play' || mode === 'journal') setMode('casebook');
      else if (mode === 'casebook') setMode('play');
      else return;
      sfx.ui();
    },
    toggleTalents() {
      if (mode === 'play' && world.trial) {
        hud.hint('Your Weekly Echo build is set before the run, on the Weekly Echo screen.', 4);
        return;
      }
      if (mode === 'play') setMode('talents');
      else if (mode === 'talents') setMode('play');
      else return;
      sfx.ui();
    },
    toggleInventory() {
      if (mode === 'play' || mode === 'defeat' || mode === 'town') {
        gearReturn = mode;
        setMode('gear');
        sfx.ui();
      } else if (mode === 'gear') {
        setMode(gearReturn);
        sfx.ui();
      }
    },
    togglePause() {
      if (closeTopOverlay()) return; // (0.75.4) a pop-up first
      if (mode === 'watch') return stopWatch();
      if (mode === 'trial') return trialHome(); // (1.9.23)
      if (mode === 'play') setMode('pause');
      else if (mode === 'pause' && pauseIn === 'settings') pauseView('main'); // (1.9.50) Esc from Settings: back to the menu
      else if (['pause', 'travel', 'talk', 'read', 'journal', 'guide', 'anvil', 'auction', 'cashshop', 'expedition', 'casebook', 'talents', 'festival'].includes(mode)) setMode('play');
      else if (mode === 'transfer' || mode === 'mp') setMode('title');
      else if (mode === 'gear') setMode(gearReturn);
    },
    /** (1.102) M, and the Map button: the atlas to look at, from anywhere in the open world. */
    toggleMap() {
      if (mode === 'travel' && travelLook) { setMode('play'); sfx.ui(); return; }
      if (mode !== 'play') return;
      if (world.mode !== 'explore' || !MAPS[world.map && world.map.id]) { hud.feedText('The map opens out in the world.'); return; }
      travelLook = true;
      travelStone = null;
      travelGate = null;
      setMode('travel');
      sfx.ui();
    },
    toggleMute() {
      settings.muted = !settings.muted;
      sfx.setMuted(settings.muted);
      music.setMuted(settings.muted);
      voice.muted = !!settings.muted;
      storeSettings(settings);
      if (!settings.muted) sfx.heal(true);
      hud.feedText(settings.muted ? 'Sound off' : 'Sound on');
      showMute();
    },
    attackMoveNear: () => (settings.attackMoveNear === 'hero' ? 'hero' : 'cursor'),
    heldAim: () => settings.heldAim !== false, // (0.61.2) Deadeye aims while R is held
    freeAim: (slot) => handAimed(slot), // (1.73) Settings: "Aim skill-shots for me" (on unless turned off); (1.74.29) or off for that skill
    // (1.8) each slot's indicator: Auto (only skills you aim: none for a spin or a skill you switch on), Always, Never.
    // (0.99.4's one switch, turned off, means Never for every slot until one is set)
    skillPreview: (slot, w) => {
      const mode = (settings.indicators && settings.indicators[slot]) || (settings.skillPreview === false ? 'off' : 'auto');
      if (mode === 'off') return false;
      if (mode === 'on') return true;
      return previewKind(w || world, slot) !== 'self';
    },
    shoulderTip: (text) => { // (0.89) a word over the shoulder (right-click does not walk)
      if (!shoulderUi) return;
      const tip = shoulderUi.querySelector('.sh-tip');
      tip.textContent = text;
      tip.classList.add('show');
      clearTimeout(shoulderTipT);
      shoulderTipT = setTimeout(() => tip.classList.remove('show'), 2200);
    },
    nextWaveKey: () => nextWaveKey(), // (0.62) the Ring's next-wave key, chosen in the menu
    skillKeys: () => skillKeyMap, // (1.33) key -> skill slot, by the player's own keys
    /** Keys that belong to an open menu. Returns true if the key was used. */
    menuKey(key) {
      if (key === 'h' && mode === 'play' && world.ring && !$('ring-bank').classList.contains('hidden')) return ringLeave() || true; // (0.59)
      // (0.58) H: home from a rift that is over
      if (key === 'h' && mode === 'play' && world.rift && world.rift.state === 'done' && world.map.id === 'rift') {
        $('rift-home').classList.remove('hidden');
        return riftHome() || true;
      }
      // The Asker's offer (0.40): 1 to 4 answer it (before the potion key gets them).
      if (!$('asker-offer').classList.contains('hidden') && /^[1-4]$/.test(key)) {
        answerAsker(['power', 'shield', 'speed', 'none'][Number(key) - 1]);
        return true;
      }
      if (mode === 'watch' && watching && key === '2') {
        watching.fast = !watching.fast;
        return true;
      }
      if (mode === 'talk') {
        if (key === 'enter') return quickQuest(null) || true;
        if (/^[1-9]$/.test(key)) return quickQuest(Number(key));
        return false;
      }
      if (mode === 'read' && key === 'enter') {
        setMode('play');
        return true;
      }
      if (mode !== 'augment' || !world.offer) return false;
      const i = ['1', '2', '3'].indexOf(key);
      if (i >= 0 && world.offer.choices[i]) {
        if (popTooSoon($('augment-cards'))) return true; // (1.73) too soon: the key waits (it is not a skill's key here)
        applyNow({ type: 'augment', id: world.offer.choices[i] });
        return true;
      }
      return false;
    },
  };

  // (1.9) The emote wheel (X): emotes on top, stickers below. A sticker not yet yours shows what earns it.
  // (1.9.19) with the wheel open, 1 to 9 and 0 are the emotes in order (before the game sees the key)
  window.addEventListener('keydown', (e) => {
    if ($('emote-wheel').classList.contains('hidden') || e.repeat || !/^[0-9-]$/.test(e.key)) return;
    const E = e.key === '-' ? WHEEL_EMOTES.find((x) => x.key === '-') : WHEEL_EMOTES[(Number(e.key) + 9) % 10]; // (1.19.3) and - for the eleventh
    if (!E) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    world.command({ type: 'emote', id: E.id });
    toggleEmoteWheel(false);
  }, true);
  function toggleEmoteWheel(force) {
    const el = $('emote-wheel');
    const open = force != null ? force : el.classList.contains('hidden');
    el.classList.toggle('hidden', !open);
    if (!open) return;
    const p = world.player;
    renderer.prefetchLooks(world.cls, world.player.spec); // (1.9.14) so a new look is ready when picked
    const em = WHEEL_EMOTES.map((E, i) => `<button type="button" class="ew-emote" data-emote="${E.id}"${E.next ? ' title="Press it again while dancing for another dance"' : ''}>${E.key ? `<kbd>${E.key}</kbd> ` : i < 10 ? `<kbd>${(i + 1) % 10}</kbd> ` : ''}${E.name}</button>`).join('')
      + (festivalOn(Date.now(), festForce) ? '<button type="button" class="ew-emote ew-snow" data-snow="1">Snowball ❄</button>' : ''); // (1.9.18)
    const mine = (id) => hasSticker(p, id);
    const st = STICKERS.filter((S) => stickerShown(S, mine(S.id))).map((S) => { // (2.5.0)
      const own = mine(S.id);
      const bossName = S.boss && ENEMIES[S.boss] ? ENEMIES[S.boss].name : '';
      const how = S.breach ? `seal a level ${S.breach} Unbound Breach` : `beat ${bossName} on Nightmare`;
      return `<button type="button" class="ew-sticker${own ? '' : ' locked'}" data-sticker="${S.id}" title="${own ? S.name : `${S.name}: ${how}`}"><canvas width="64" height="64" data-paint="${S.id}"></canvas></button>`;
    }).join('');
    const got = STICKERS.filter((S) => mine(S.id)).length;
    // (1.9.3) titles: the ones earned, then the ones still to earn (greyed, saying how)
    const titles = `<button type="button" class="ew-title${p.title ? '' : ' on'}" data-title="">None</button>` + titlesShown(p).map((T) => {
      const own = T.ok(p);
      return `<button type="button" class="ew-title${own ? '' : ' locked'}${p.title === T.id && own ? ' on' : ''}" data-title="${T.id}" title="${own ? `${T.name} · owned: ${powerText(ownStat('title', T.id))} · worn: ${powerText(lookStat('title', T.id))}` : `${T.name}: ${T.how} · owned: ${powerText(ownStat('title', T.id))} · worn: ${powerText(lookStat('title', T.id))}`}">${T.name}</button>`;
    }).join('');
    // (1.9.14) outfits: the original look, or a Keep sworn's (a man's or a woman's)
    const SLw = SPEC_LOOKS[p.spec]; // (1.21.3) no Sworn: your own look, and your subclass's earned one once it is yours
    const looks = [[null, SLw ? SLw.base : 'Original'], ...(SLw && specLookOk(p) ? [['u', SLw.name]] : [])].map(([id, name]) => `<button type="button" class="ew-title${(p.outfit || null) === id ? ' on' : ''}" data-outfit="${id || ''}">${name}</button>`).join('');
    // (1.9.8) companions, the same way
    const pets = `<button type="button" class="ew-title${p.pet ? '' : ' on'}" data-pet="">None</button>` + COMPANIONS.filter((C) => stickerShown(C, !!p.wishkin && C.ok(p))).map((C) => {
      const own = !!p.wishkin && C.ok(p); // (1.20)
      return `<button type="button" class="ew-title${own ? '' : ' locked'}${p.pet === C.id && own ? ' on' : ''}" data-pet="${C.id}" title="${own ? C.name : `${C.name}: ${C.how}`}">${C.name}</button>`;
    }).join('');
    el.innerHTML = `<div class="ew-head">Emotes <span>Move or act to stop one</span></div><div class="ew-row">${em}</div>
      <div class="ew-head">Stickers <span>${got} of ${STICKERS.length} · earn more from Nightmare bosses and Breaches</span></div><div class="ew-grid">${st}</div>
      <div class="ew-foot">Looks, companions and titles are in your Inventory's Cosmetics tab (<kbd>Tab</kbd>) · <kbd>Shift+X</kbd> or <kbd>Esc</kbd> closes</div>`; // (1.13.8) they moved there
    { // (1.71.10) the faces are your own subclass's (or class's), painted again once its face has loaded
      const look = p.spec || world.cls || null;
      const paint = () => { for (const cv of el.querySelectorAll('canvas[data-paint]')) { const g = cv.getContext('2d'); g.clearRect(0, 0, 64, 64); drawSticker(g, cv.dataset.paint, 64, look); } };
      paint();
      if (look && !stickerFace(look, paint)) { /* painted again when it arrives */ }
    }
    for (const b of el.querySelectorAll('[data-emote]')) b.addEventListener('click', () => { world.command({ type: 'emote', id: b.dataset.emote }); toggleEmoteWheel(false); });
    for (const b of el.querySelectorAll('[data-snow]')) b.addEventListener('click', () => { world.command({ type: 'snowball' }); toggleEmoteWheel(false); });
    for (const b of el.querySelectorAll('[data-outfit]')) b.addEventListener('click', () => {
      applyNow({ type: 'outfit', id: b.dataset.outfit || null });
      toggleEmoteWheel(true);
    });
    for (const b of el.querySelectorAll('[data-pet]')) b.addEventListener('click', () => {
      if (b.classList.contains('locked')) return hud.hint(b.title, 4);
      applyNow({ type: 'pet', id: b.dataset.pet || null });
      toggleEmoteWheel(true);
    });
    for (const b of el.querySelectorAll('[data-title]')) b.addEventListener('click', () => {
      if (b.classList.contains('locked')) return hud.hint(b.title, 4);
      applyNow({ type: 'title', id: b.dataset.title || null });
      toggleEmoteWheel(true);
    });
    for (const b of el.querySelectorAll('[data-sticker]')) b.addEventListener('click', () => {
      if (b.classList.contains('locked')) return hud.hint(b.title, 4);
      world.command({ type: 'sticker', id: b.dataset.sticker });
      toggleEmoteWheel(false);
    });
  }

  const input = new Input({
    canvas,
    renderer,
    getWorld: () => world,
    isPlaying: () => mode === 'play' && !sceneOn && !guideWalkOn(), // (14 Dec) a story scene holds the hero still until it ends; (2.14.0) so does a guided walk
    actions,
  });

  // The browser's own right-click menu never opens over the game, dialogs included.
  // Text boxes keep it so a room code or save code can still be pasted with the mouse.
  window.addEventListener('contextmenu', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault();
  });
  // Right-click outside an open window closes it. The margin around the window means a
  // right-click that only just misses it does not throw the player out by accident.
  const CLOSE_MARGIN = 56;
  const CLOSABLE = {
    talk: '#talk .menu-card',
    read: '#read .menu-card',
    journal: '#journal .menu-card',
    talents: '#talents .menu-card',
    travel: '#travel .menu-card',
    gear: '#inventory',
  };
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 2) return;
    const card = CLOSABLE[mode] && document.querySelector(CLOSABLE[mode]);
    if (!card) return;
    const r = card.getBoundingClientRect();
    const m = CLOSE_MARGIN;
    if (e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m) return;
    e.preventDefault();
    if (mode === 'gear') actions.toggleInventory();
    else {
      setMode('play');
      sfx.ui();
    }
  });

  // --------------------------------------------------------------- buttons
  const armThenRun = (btn, armedText, run) => {
    if (btn.dataset.armed === '1') {
      // A double-click must never count as "yes, delete": the second click has to come a moment later. (1.16.11: a
      // quarter second, not 0.7 s: a quick but deliberate second click was being swallowed, so it took three)
      if (performance.now() - (btn._armedAt || 0) < 250) return;
      btn.dataset.armed = '';
      run();
    } else {
      btn.dataset.armed = '1';
      btn._armedAt = performance.now();
      btn.dataset.label = btn.textContent;
      btn.textContent = armedText;
      // One timer per button, so an old one cannot cancel a fresh confirmation early.
      clearTimeout(btn._disarm);
      btn._disarm = setTimeout(() => {
        if (btn.dataset.armed === '1') {
          btn.dataset.armed = '';
          btn.textContent = btn.dataset.label;
        }
      }, 4000);
    }
  };
  function startFresh() {
    backupNow('before starting fresh');
    clearAllOffline();
    clearTrackScope('off:'); // (1.27.3) every offline hero's pins too
    for (const k of Object.keys(account)) delete account[k];
    Object.assign(account, { gold: 0, tickets: CONFIG.START_TICKETS, signs: [] });
    account.casebook = Casebook.freshBook(null);
    storeAccount(account);
    settings.backupSeen = (loadBackups().best || {}).t; // a deliberate fresh start: no "missing progress?" note
    settings.openingSeen = false; // (1.74.26) Ko Ko: "Start fresh also does not allow me to view the opening scene again"
    storeSettings(settings);
    save = null;
    world = makeWorld({ save });
    resetViews();
    caseBadge();
    refreshTitle();
    $('title-save').textContent = 'Everything offline in this browser is gone: a fresh start. (A backup was kept, under Move saves, in case you change your mind.)';
  }
  // A new character always starts at the beginning of the story, in Haven.
  const wipe = () => {
    if (realmOn) return; // (2.12.0) the Test Realm's hero is not a real one: nothing real is deleted from it
    clearSave(world.cls); // keeps a backup first
    clearTrackScope(`off:${world.cls}`); // (1.27.3) and its pins go with it
    settings.backupSeen = (loadBackups().best || {}).t; // a deliberate fresh start: no "missing progress?" note for it
    storeSettings(settings);
    save = null;
    startExplore(true);
  };

  // Class picker on the title screen. Each class is a separate character.
  /**
   * (15 Dec) Character select and creation (ui/chars.js), as MapleStory's. Offline, this browser's characters; the
   * first time (none yet), straight to creation, then the opening with the character made.
   */
  let charsNext = 'offline', charPick = null, makePick = null, makeAppearance = null;
  const AP0 = (s) => (s && s.ap ? s.ap : null);
  let onlineGo = null; // (15 Dec) online: what Start does once a character is chosen
  function onlineChars() {
    try { const c = Online.cachedChars(Online.baseOf(DEFAULT_SERVER)) || {}; return Object.keys(c).filter((k) => keyOk(k) && clsOfKey(k)).map((k) => ({ key: k, cls: clsOfKey(k), spec: c[k].spec || null, path: c[k].path || (k !== clsOfKey(k) ? k.split('~')[0] : null), name: c[k].name || null, level: c[k].level || 1, ap: c[k].ap || null, weapon: c[k].weapon || null, gear: c[k].gear, appearance: c[k].appearance, plain: c[k].plain, outfit: c[k].outfit || null })); } catch (err) { return []; }
  }
  function charList() {
    if (charsNext === 'online' && Online.signedIn(Online.baseOf(DEFAULT_SERVER))) {
      const list = onlineChars();
      if (settings.made && !list.some((c) => c.key === settings.made.key)) list.push({ key: settings.made.key, cls: clsOfKey(settings.made.key), spec: null, path: settings.made.key, name: settings.made.name, appearance: settings.made.appearance, level: 1, ap: null }); // made, not yet on the server
      return list.sort((a, b) => (b.level - a.level) || a.key.localeCompare(b.key));
    }
    return listSaveKeys().map((k) => ({ k, s: loadSave(k) })).filter((x) => x.s && clsOfKey(x.k))
      .map(({ k, s }) => ({ key: k, cls: clsOfKey(k), spec: s.spec || null, path: s.path || null, name: s.name || null, level: s.level || 1, ap: AP0(s), weapon: (s.equipped && s.equipped.weapon) || null, gear: gearLook(s.equipped), appearance: s.appearance, plain: !!s.plain, outfit: !s.plain && s.outfit === 'u' ? 'u' : null }))
      .sort((a, b) => (b.level - a.level) || a.key.localeCompare(b.key));
  }
  function openChars(next) {
    if (LIVE_SITE && (next!=='online' || !acct.info)) return setMode('title');
    charsNext = next;
    makeAppearance = null;
    sfx.unlock && sfx.unlock();
    if (!charList().length) { makePick = null; return setMode('charmake'); } // nobody yet: make one first
    charPick = charKey();
    setMode('chars');
  }
  function selectChar(key) {
    const c = clsOfKey(key);
    if (!c) return;
    settings.cls = c;
    settings.char = key === c ? null : key;
    storeSettings(settings);
    save = loadSave(key);
    world = makeWorld({ save });
    resetViews();
    refreshTitle();
  }
  function renderChars() {
    const list = charList();
    if (!list.length) charStage.stop();
    renderSelect($('chars'), list, {
      selected: charPick, mode: charsNext,
      world: charsNext === 'online' ? worldName || 'Haven' : 'This computer',
      hint: charsNext === 'online' ? 'Next, you choose a channel.' : '',
      onPick: (k) => { charPick = k; sfx.ui(); },
      onShow: (c, stage, turn) => {
        if (!charStage.ok) return;
        if (charStage.canvas.parentElement !== stage) stage.appendChild(charStage.canvas);
        charStage.show([{ ...c, turn, featured: true }], () => stage, c.key);
        charStage.start();
      },
      onStart: (k) => {
        selectChar(k);
        if (charsNext === 'online') return openChannels(() => { const go = () => goOnline(false, worldUrl, chPick); return openingNow() ? startOpening(go) : go(); }); // (2.3) a channel first
        if (openingNow()) return startOpening('offline'); // (a first character: the opening, with it)
        startExplore();
      },
      onCreate: () => { makePick = null; makeAppearance = null; setMode('charmake'); },
      onDelete: (k) => confirmModal({
        title: `Delete ${esc((loadSave(k) || {}).name || CLASSES[clsOfKey(k)].name)}?`,
        html: '<p>This character and everything it carries are gone for good (a backup is kept in this browser first).</p>',
        ok: 'Delete', arm: 1200, okClass: 'danger',
        onOk: () => { clearSave(k); if (charKey() === k) { settings.char = null; storeSettings(settings); } charPick = null; renderChars(); },
      }),
      onBack: () => setMode(charsNext === 'online' ? 'worlds' : 'title'),
    });
  }
  /** (15 Dec) Make a character (the creation page's Create): kept, chosen, and then the opening (a brand-new player) or the select screen. */
  function makeChar(sp, name, taken = new Set(listSaveKeys().map((k) => pathOf(loadSave(k))).filter(Boolean))) {
    if (charList().length >= CHAR_SLOTS || taken.has(sp) || !SPECS[sp] || !NAME_RX.test(name)) return false;
    const sv = newCharSave(sp, name, (burningNow(Date.now()) || {}).name || null, makeAppearance); // (2.6.0) a Burning window: it burns (online, the server decides)
    storeSave(sv, sp);
    if (charsNext === 'online') { settings.made = { key: sp, name, appearance: sv.appearance }; storeSettings(settings); } // (the server makes it on joining)
    charPick = sp;
    selectChar(sp);
    sfx.levelUp();
    if (charsNext === 'online') { openChannels(() => { const go = () => goOnline(false, worldUrl, chPick); return openingNow() ? startOpening(go) : go(); }); return true; } // (2.3) online: a channel, then the opening (a brand-new player) or straight in
    if (openingNow()) { startOpening('offline'); return true; } // a brand-new player: the opening with this character
    setMode('chars');
    return true;
  }
  const specNth = (sp) => Math.max(0, Object.keys(SPECS).filter((k) => SPECS[k].cls === SPECS[sp].cls).indexOf(sp)); // (2.20.4) which of its class's three
  function renderCharMake() {
    const taken = new Set(listSaveKeys().map((k) => pathOf(loadSave(k))).filter(Boolean));
    const root = $('charmake');
    renderMake(root, {
      taken, pick: makePick, ratings: SPEC_RATINGS, accents: SPEC_ACCENT,
      burning: (() => { const B = burningNow(Date.now()); return B ? `${B.name}: a hero made now gains ${CONFIG.BURNING.extra + 1} levels at a time until level ${CONFIG.BURNING.until}, in Kindled gear that keeps up. Ends ${B.to}.` : ''; })(), // (2.6.0) (2.16.8) and the Kindled set; (2.20.4) shorter
      burnShort: (() => { const B = burningNow(Date.now()); return B ? `${B.name}: ${CONFIG.BURNING.extra + 1} levels at a time until level ${CONFIG.BURNING.until}` : ''; })(), // (2.20.4) one line on the card; the whole of it on hover
      onPick: (sp) => { makePick = sp; sfx.classPick(SPECS[sp].cls, specNth(sp)); renderCharMake(); }, // (2.20.4) each path at its own pitch
      onFind: () => { sfx.ui(); openFindMain(); }, // (2.16.8)
      onCustomize: (cls, job, form) => {
        closeWardrobe = openWardrobe(charStage, cls, { appearance: makeAppearance }, value => {
          makeAppearance = value;
        }, { job, form });
      },
      onMake: (sp, name) => makeChar(sp, name, taken),
      // (15 Dec) online: the server says whether the name is free (no two characters share one); offline, any name
      check: async (name) => {
        if (charsNext !== 'online' || !acct.base || !acct.info) return { free: true };
        try { const r = await Online.call(acct.base, '/account/name', { method: 'POST', body: { name } }); return r.free ? { free: true } : { free: false, reason: r.reason || 'That name is taken.' }; }
        catch (err) { return { free: true }; } // (the server checks it again on joining)
      },
      onBack: () => (charList().length ? setMode('chars') : setMode(charsNext === 'online' ? 'worlds' : 'title')),
    });
  }
  // ---------------------------------------------------------------- (2.3) login, worlds, channels
  // Ko Ko, 15 Dec: "We won't need players to select a class before they join (can remove our current main page, new
  // players only select their class during character creation). Perhaps instead they can see a login page, first,
  // then select a server, then select their character. Finally after selecting/ creating a server, they can choose a
  // channel to join and they will get into the game (very much like maple)." Offline play: "Remove offline", kept only
  // on a copy of the game that is not the live site (for testing updates there).
  let worldUrl = DEFAULT_SERVER, worldName = '', chPick = 0, chThen = null, chMode = 'join', chLoads = null;
  const loginMsg = (t, ok) => { $('login-msg').textContent = t || ''; $('login-msg').classList.toggle('ok', !!ok); };
  function loginView() {
    if ($('acct').parentElement !== $('login-acct')) { $('login-acct').appendChild($('acct')); $('acct-msg').textContent = ''; } // the sign-in, here while on this page (old notes, like "Signed out.", left behind)
    const saved = !!(settings.serverPass || '').trim();
    $('login-pass-row').classList.toggle('pub-hide', publicSeen.get(serverNow()) === true); // (2.18.2) a server open to everyone asks for none
    $('login-pass-row').classList.toggle('saved', saved);
    $('login-pass-desc').innerHTML = saved ? 'Saved on this computer. <button type="button" class="link-btn" id="btn-login-pass-change">Change it</button>' : 'Ask whoever invited you. An invite link fills it in.';
    if (saved) $('btn-login-pass-change').addEventListener('click', () => { $('login-pass-row').classList.remove('saved'); $('login-pass').focus(); });
    $('btn-explore').textContent = 'Play offline (this copy of the game, for testing)';
    // (2.3.1) Ko Ko: "login page UI could still use alot of improvement". One clear step: signed out, the sign-in
    // buttons are the way in (signing in goes straight on); signed in, one Play button and who you are
    const cfg = acct.cfg, who = cfg && acct.info;
    const box = $('login-box');
    box.classList.toggle('signed-in', !!who);
    box.classList.toggle('needs-sign', !!cfg && !who);
    $('login-h').textContent = who ? 'Welcome back' : 'Log in';
    $('login-sub').textContent = who ? `Signed in as ${who.name}.` : cfg ? 'Sign in to play. Your characters are kept with your account, the same on any computer.' : LIVE_SITE ? 'Connect to Afterwish to sign in and play.' : publicSeen.get(serverNow()) === true ? 'Log in to play.' : 'Type the passcode to play.';
    $('btn-login').textContent = who ? 'Play' : 'Log in';
  }
  async function doLogin() {
    const typed = $('login-pass').value.trim();
    $('login-pass').value = '';
    if (typed) { settings.serverPass = typed; storeSettings(settings); }
    if (!(settings.serverPass || '').trim() && !(await isPublic(serverNow()))) { loginView(); loginMsg('Type the passcode: ask whoever invited you.'); $('login-pass').focus(); return; } // (2.18.2) unless the server asks for none
    if (!acct.cfg) await refreshAccount();
    if (LIVE_SITE && !acct.cfg) { loginMsg('Cannot reach the account server. Check your connection and try again.'); return; }
    if (acct.cfg && !acct.info) { loginMsg('Sign in to your Afterwish account first.'); return; }
    loginMsg('');
    openWorlds();
  }
  $('btn-login').addEventListener('click', doLogin);
  $('login-pass').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } });
  const worldList = () => (SERVERS.some((s) => s.url === DEFAULT_SERVER) ? SERVERS : [{ id: 'custom', name: 'This address', region: DEFAULT_SERVER.replace(/^wss?:\/\//, ''), url: DEFAULT_SERVER }, ...SERVERS]);
  function openWorlds() {
    setMode('worlds');
    const box = $('world-list');
    box.innerHTML = '';
    for (const w of worldList()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wl-world';
      b.dataset.url = w.url;
      b.innerHTML = `<b>${esc(w.name)}</b><span class="wl-load">Checking...<i style="--f:0"></i></span><span class="wl-where">${esc(w.region || '')}</span>`;
      b.addEventListener('click', () => { if (b.classList.contains('down')) return; worldUrl = w.url; worldName = w.name; sfx.ui(); openChars('online'); });
      box.appendChild(b);
      serverHealth(w.url).then((h) => {
        const load = b.querySelector('.wl-load');
        if (!h || !h.open) { b.classList.add('down'); load.innerHTML = h ? 'Closed' : 'Not answering'; return; }
        load.innerHTML = `${h.players} of ${h.max} playing<i style="--f:${Math.min(1, h.players / Math.max(1, h.max)).toFixed(2)}"></i>`;
      });
    }
    if (!LIVE_SITE) { // (testing on a copy of the game) this browser's own characters
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'btn-world-offline';
      b.className = 'wl-world offline';
      b.innerHTML = '<b>This computer</b><span class="wl-load">Offline</span><span class="wl-where">Characters kept in this browser, for testing. Not on the live site.</span>';
      b.addEventListener('click', () => openChars('offline'));
      box.appendChild(b);
    }
    const first = box.querySelector('.wl-world');
    if (first) first.focus();
  }
  $('btn-worlds-back').addEventListener('click', () => setMode('title'));
  /** The channels of the world chosen: `then` once one is chosen ('join'), or Change Channel in the game ('change'). */
  function openChannels(then, how = 'join') {
    chThen = then;
    chMode = how;
    chLoads = null;
    setMode('channels');
    $('cn-msg').textContent = '';
    const who = (world && world.player && world.player.charName) || CLASSES[settings.cls].name;
    $('cn-sub').textContent = how === 'change' ? `${worldName || 'Haven'} · you are in channel ${net && net.channel}` : `${worldName || 'Haven'} · ${who}`;
    renderChannels();
    serverHealth(how === 'change' && net ? net.url : worldUrl).then((h) => { if (mode !== 'channels') return; chLoads = h; renderChannels(); });
  }
  function renderChannels() {
    const h = chLoads, n = (h && Array.isArray(h.channels) && h.channels.length) || (net && net.channels) || 4, max = (h && h.chMax) || 16;
    const loads = (h && h.channels) || [];
    const here = chMode === 'change' && net ? net.channel : 0;
    const full = (i) => loads[i - 1] != null && loads[i - 1] >= max;
    if (!chPick || chPick > n || full(chPick) || chPick === here) {
      // the fullest with room (so people meet), else the first
      let best = 0;
      for (let i = 1; i <= n; i++) if (!full(i) && i !== here && (!best || (loads[i - 1] || 0) > (loads[best - 1] || 0))) best = i;
      chPick = best || 1;
    }
    const box = $('channel-list');
    box.innerHTML = '';
    for (let i = 1; i <= n; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cn-ch' + (i === here ? ' here' : '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(i === chPick));
      b.dataset.ch = String(i);
      b.disabled = full(i) || i === here;
      const c = loads[i - 1];
      b.innerHTML = `Channel ${i}<i style="--f:${c == null ? 0 : Math.min(1, c / max).toFixed(2)}"></i><small>${i === here ? 'You are here' : c == null ? '' : full(i) ? 'Full' : c ? `${c} playing` : 'Empty'}</small>`;
      b.addEventListener('click', () => { chPick = i; sfx.ui(); renderChannels(); });
      b.addEventListener('dblclick', () => { chPick = i; channelGo(); });
      box.appendChild(b);
    }
  }
  function channelGo() {
    if (!chPick) return;
    if (chMode === 'change') {
      if (net && net.room) net.room.send({ t: 'cmd', cmd: { type: 'channel', ch: chPick } });
      setMode('play');
      return;
    }
    settings.channel = chPick;
    storeSettings(settings);
    const then = chThen;
    chThen = null;
    if (then) then();
  }
  $('btn-channel-go').addEventListener('click', channelGo);
  $('btn-channels-back').addEventListener('click', () => setMode(chMode === 'change' ? 'play' : 'chars'));
  $('btn-channel').addEventListener('click', () => { if (net && net.server && net.channel) openChannels(null, 'change'); });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat) return;
    if (mode === 'worlds') { e.preventDefault(); setMode('title'); }
    else if (mode === 'channels') { e.preventDefault(); $('btn-channels-back').click(); }
  });
  window.addEventListener('resize', () => { if (mode === 'chars') renderChars(); });
  loginView(); refreshAccount(); // (2.3) the page opens on the login

  function selectClass(id) {
    settings.cls = id;
    storeSettings(settings);
    save = loadSave(id);
    world = makeWorld({ save });
    resetViews();
    refreshTitle();
  }
  for (const id of CLASS_IDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.cls = id;
    // (1.35) each class by its face, its name and what it does
    b.innerHTML = `<img src="portraits/class/${id}.webp" alt="" draggable="false"><span><b>${esc(CLASSES[id].name)}</b><i>${esc(CLASSES[id].role)}</i></span><em class="cp-lv"></em>`; // (1.35.2) and the hero you have there
    b.addEventListener('click', () => {
      sfx.unlock && sfx.unlock();
      sfx.classPick(id); // (1.12.10) each class its own sound
      selectClass(id);
    });
    $('class-picker').appendChild(b);
  }

  $('btn-explore').addEventListener('click', () => openChars('offline')); // (15 Dec) the character select first (a brand-new player: creation, then the opening)
  // (1.35.2) the arrows beside the portrait, and the arrow keys, step through the classes
  {
    const step = (d) => { const i = CLASS_IDS.indexOf(settings.cls), id = CLASS_IDS[(i + d + CLASS_IDS.length) % CLASS_IDS.length]; sfx.unlock && sfx.unlock(); sfx.classPick(id); selectClass(id); };
    $('class-prev').addEventListener('click', () => step(-1));
    $('class-next').addEventListener('click', () => step(1));
    window.addEventListener('keydown', (e) => {
      if (mode !== 'title' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || !$('title-controls').classList.contains('hidden') || !$('title-newsbox').classList.contains('hidden')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    });
  }
  // (1.35) the controls, as a window on the title page: the button opens it; Esc, the cross or a click outside closes it
  {
    // (1.35.4) and "Happening now" in full, the same way
    {
      const nb = $('title-newsbox'), close = () => nb.classList.add('hidden');
      const open = () => nb.classList.remove('hidden');
      $('title-news').addEventListener('click', open);
      $('title-news').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      $('btn-newsbox-close').addEventListener('click', close);
      nb.addEventListener('mousedown', (e) => { if (e.target === nb) close(); });
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !nb.classList.contains('hidden')) { close(); e.stopPropagation(); e.preventDefault(); } }, true);
    }
    const box = $('title-controls');
    const shut = () => box.classList.add('hidden');
    $('btn-title-controls').addEventListener('click', () => box.classList.remove('hidden'));
    $('btn-controls-close').addEventListener('click', shut);
    box.addEventListener('mousedown', (e) => { if (e.target === box) shut(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.classList.contains('hidden')) { shut(); e.stopPropagation(); e.preventDefault(); } }, true);
  }
  // (1.5) the controls, in the pause menu too (a copy of the title screen's card)
  { const card = $('title-controls'); if (card) $('pause-controls').innerHTML = card.querySelector('.controls').outerHTML + (card.querySelector('.legend') ? card.querySelector('.legend').outerHTML : ''); }
  $('btn-title-weekly').addEventListener('click', () => {
    // (0.60) straight to the Weekly Echo from the title screen
    if (!save) save = loadSave(charKey());
    world = makeWorld({ save });
    openTrial();
  });
  $('btn-explore-offline').addEventListener('click', () => openChars('offline'));
  $('btn-online-alone').addEventListener('click', () => playOnline(true)); // (15 Dec) the character select first
  $('btn-signin').addEventListener('click', () => {
    $('mp-more').open = false;
    // (15 Dec) as MapleStory: sign in first, then the characters (a brand-new player: creation, then the opening, and
    // through Bram's gate straight into Haven). Before, a new player had the opening first and this window after it.
    openMp({ toChars: true, lead: 'Sign in first: your characters are kept with your account, safe from a cleared browser and the same on any computer. Then the passcode, and you choose or make your character.' });
  });
  // (0.57.2) Start fresh: every offline hero, gold, shards, rebirths and Ex Voto in this browser go
  // (a backup is kept first). Online characters, settings and the sign-in are not touched.
  $('btn-fresh').addEventListener('click', (e) => armThenRun(e.currentTarget, 'Click again: delete every offline hero, gold and rebirth in this browser', startFresh));
  $('btn-resume').addEventListener('click', () => setMode('play'));
  $('btn-travel-close').addEventListener('click', () => setMode('play'));

  // --------------------------------------------- moving saves between browsers
  const transferMsg = (text, ok) => {
    const el = $('transfer-msg');
    el.textContent = text;
    el.className = 'setting-desc ' + (ok ? 'ok' : 'bad');
  };
  const whenText = (t) => {
    const d = new Date(t);
    const today = new Date().toDateString() === d.toDateString();
    return (today ? 'Today' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };
  function renderBackups() {
    const list = $('backup-list');
    list.innerHTML = '';
    const b = loadBackups();
    const rows = b.recent.map((x) => ({ x, best: false }));
    if (b.best && !b.recent.some((x) => x.t === b.best.t)) rows.push({ x: b.best, best: true });
    if (!rows.length) {
      list.innerHTML = '<p class="setting-desc">No backups yet. One is made once you have a character.</p>';
      return;
    }
    for (const { x, best } of rows) {
      const row = document.createElement('div');
      row.className = 'backup-row' + (best || (b.best && x.t === b.best.t) ? ' best' : '');
      const info = document.createElement('div');
      info.innerHTML = `<div></div><div class="when"></div>`;
      info.firstChild.textContent = describeSaves(x);
      info.lastChild.textContent = `${whenText(x.t)} · ${x.why}${b.best && x.t === b.best.t ? ' · most progress' : ''}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost tiny';
      btn.textContent = 'Restore';
      btn.addEventListener('click', () => armThenRun(btn, 'Click again to restore', () => restoreFrom(x)));
      row.append(info, btn);
      list.appendChild(row);
    }
  }
  function restoreFrom(backup) {
    persist();
    if (!restoreBackup(backup)) {
      transferMsg('This browser would not let the game save (private window?). Nothing was changed.', false);
      return;
    }
    Object.assign(settings, loadSettings());
    const acc = loadAccount();
    if (acc) Object.assign(account, acc);
    if (!CLASS_IDS.includes(settings.cls)) settings.cls = 'warrior';
    save = loadSave(charKey());
    world = makeWorld({ save });
    resetViews();
    transferMsg(`Restored: ${describeSaves(backup)}. What was here before is in the backup list, in case you want it back.`, true);
    renderBackups();
    refreshTitle();
  }
  function openTransfer() {
    persist();
    transferMsg('', true);
    $('import-code').value = '';
    renderBackups();
    setMode('transfer');
  }
  $('btn-transfer').addEventListener('click', openTransfer);
  $('btn-transfer-close').addEventListener('click', () => setMode('title'));
  $('btn-export-file').addEventListener('click', () => {
    persist();
    const blob = new Blob([JSON.stringify(exportSaves(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `stunned-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    transferMsg('Save file downloaded. If nothing appeared, use "Copy save code" instead.', true);
  });
  $('btn-export-code').addEventListener('click', async () => {
    persist();
    const code = exportCode();
    $('import-code').value = code;
    try {
      await navigator.clipboard.writeText(code);
      transferMsg('Save code copied. Paste it into the box on the other browser and press "Import pasted code".', true);
    } catch (err) {
      $('import-code').select();
      transferMsg('Your browser blocked copying, so the code is in the box below: select it all and copy it.', true);
    }
  });
  let pending = null; // a save checked and waiting for the second click
  const tryImport = (text, btn) => {
    let obj;
    try {
      obj = parseSaves(text);
    } catch (err) {
      transferMsg(err.message, false);
      return;
    }
    if (pending !== text) {
      pending = text;
      transferMsg(`Found: ${describeSaves(obj)}. Press "Import pasted code" to replace this browser's saves with it.`, true);
      return;
    }
    pending = null;
    if (!importSaves(obj)) {
      transferMsg('This browser would not let the game save (private window?). Nothing was changed.', false);
      return;
    }
    Object.assign(settings, loadSettings());
    const acc = loadAccount();
    if (acc) Object.assign(account, acc);
    if (!CLASS_IDS.includes(settings.cls)) settings.cls = 'warrior';
    save = loadSave(charKey());
    world = makeWorld({ save });
    resetViews();
    transferMsg(`Imported: ${describeSaves(obj)}.`, true);
    refreshTitle();
  };
  $('btn-import-code').addEventListener('click', (e) => tryImport($('import-code').value, e.currentTarget));
  $('btn-import-file').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const text = await f.text();
    pending = null;
    $('import-code').value = text;
    tryImport(text); // checks it and asks for one more click on "Import pasted code" to confirm
  });
  for (const id of ['btn-talk-close', 'btn-read-close', 'btn-journal-close', 'btn-casebook-close', 'btn-talents-close']) $(id).addEventListener('click', () => setMode('play'));
  // (1.0) the journal's right side: the quests you could take up, or the glimmers found (was "what the road remembers")
  const JTABS = [['jt-goals', 'journal-goals'], ['jt-avail', 'journal-avail'], ['jt-lore', 'journal-lore-wrap'], ['jt-story', 'journal-story'], ['jt-coll', 'journal-coll'], ['jt-codex', 'journal-codex']]; // (1.77) and the Chain Codex // (1.7) and the story so far; (1.9.10) the collection
  for (const [btn, show] of JTABS) $(btn).addEventListener('click', () => {
    for (const [b, el] of JTABS) { $(b).classList.toggle('on', b === btn); $(el).classList.toggle('hidden', el !== show); }
  });
  $('btn-casebook').addEventListener('click', () => actions.toggleCasebook());
  $('btn-guide').addEventListener('click', () => actions.toggleGuide()); // (2.5.1)
  $('btn-anvil-close').addEventListener('click', () => { if (mode === 'anvil') setMode('play'); }); // (2.5.2)
  $('btn-auction-close').addEventListener('click', () => { if (mode === 'auction') setMode('play'); }); // (2.5.3)
  // (2.5.3) Ko Ko: "in maple players can access the auction shop from their UI in any town, without a specific NPC"
  $('btn-auction').addEventListener('click', () => actions.toggleAuction());
  // (2.6.5) The Cash Shop (sim/cashshop.js). Ko Ko, 19 Dec 2026: "we can make a cash shop with the character
  // customization token temporarily listed as free". Get claims one (the sim's cashClaim); a hero holding one is shown
  // Change my look instead, which opens the wardrobe.
  $('btn-cashshop').addEventListener('click', () => actions.toggleCashShop());
  $('btn-cashshop-close').addEventListener('click', () => { if (mode === 'cashshop') setMode('play'); });
  inventory.cosUi.cashShop = () => actions.toggleCashShop();
  function renderCashShop() {
    const p = world && world.player;
    if (!p) return;
    $('cashshop-body').innerHTML = CASH_SHOP.map((item) => {
      const U = USE[item.id], have = useCount(p, item.id);
      const act = world.trial ? '<span class="cash-note">Not during a trial</span>'
        : have ? `<button type="button" class="primary" data-cash-use="${item.id}">Change my look</button>`
        : `<button type="button" class="primary" data-cash-get="${item.id}">Get</button>`;
      return `<div class="cash-item" data-cash="${item.id}">
        <div class="cash-icon" style="--c:${U.color}"><i class="use-ico${U.glyph ? ' g-' + U.glyph : ''}" aria-hidden="true"></i></div>
        <div class="cash-text"><b>${esc(U.name)}</b><span>${esc(item.blurb)}</span><small>${have ? `You have ${have}. Get another once it is used.` : 'One at a time while it is free.'}</small></div>
        <div class="cash-price">${item.free ? '<b>Free</b><small>for now</small>' : ''}</div>
        <div class="cash-act">${act}</div>
      </div>`;
    }).join('') + dmgSkinsHtml(p);
    // (2.13.1) each skin's demo drawn as it shows in a fight: a hit of each kind, and a crit
    for (const d of $('cashshop-body').querySelectorAll('[data-demo]')) {
      const arts = [['12,480', 'phys', false], ['9,215', 'magic', false], ['38,906', 'phys', true]].map(([t, kind, crit]) => drawNumber(t, { skin: d.dataset.demo, kind, crit, px: crit ? 52 : 38 }));
      if (arts.every(Boolean)) { d.innerHTML = ''; for (const a of arts) d.appendChild(a); }
    }
  }
  /** (2.12.4) Damage skins (sim/dmgskins.js): each with a hit and a crit in its look, and Use (free for now). */
  /** (2.13.1) A hit's number, drawn in its skin and kind (ui/dmgnum.js), sized by how it landed. */
  hud.numberArt = (text, cls) => {
    const skin = (/skin-([a-z]+)/.exec(cls) || [])[1] || 'classic', kind = (/k-([a-z]+)/.exec(cls) || [])[1] || 'phys';
    const crit = /\bcrit\b/.test(cls), big = /\b(heavy|huge)\b/.test(cls);
    return drawNumber(text, { skin, kind, crit, px: crit ? (big ? 66 : 58) : big ? 48 : 42 }); // (the canvas has room round its digits: these are about two-thirds digit)
  };
  numbersReady();
  function dmgSkinsHtml(p) {
    const mine = p.dmgSkin || 'classic';
    return `<div class="cash-skins"><h3>Damage skins</h3><p class="cash-note">How the numbers of your own hits look. A look only: never any power.</p>
      ${DMG_SKINS.map((S) => `<div class="cash-skin${S.id === mine ? ' on' : ''}">
        <div class="sk-demo" data-demo="${S.id}"><div class="float dmg skin-${S.id}"><span>12,480</span></div><div class="float dmg crit skin-${S.id}"><span>38,906</span></div></div>
        <div class="sk-text"><b>${esc(S.name)}</b><span>${esc(S.blurb)}</span></div>
        <div class="cash-act">${S.id === mine ? '<span class="cash-note">Wearing</span>' : `<span class="cash-price"><b>Free</b><small>for now</small></span> <button type="button" class="primary" data-skin="${S.id}">Use</button>`}</div>
      </div>`).join('')}</div>`;
  }
  $('cashshop-body').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !world || !world.player) return;
    if (b.dataset.cashGet) { applyNow({ type: 'cashClaim', id: b.dataset.cashGet }); sfx.ui(); return; }
    if (b.dataset.skin) { applyNow({ type: 'dmgSkin', id: b.dataset.skin }); sfx.ui(); return; } // (2.12.4)
    if (b.dataset.cashUse) { setMode('play'); later(50, () => inventory.cosUi.customize()); }
  });
  $('btn-exped').addEventListener('click', () => { if (mode === 'expedition') setMode('play'); else if (mode === 'play' || mode === 'talk') { setMode('expedition'); sfx.ui(); } }); // (2.6.1); (2.6.2) from a talk too (the guide starts there)
  $('btn-exped-close').addEventListener('click', () => { if (mode === 'expedition') setMode('play'); });
  $('btn-guide-close').addEventListener('click', () => { if (mode === 'guide') setMode('play'); });
  $('btn-guide-tuts').addEventListener('click', () => { if (mode === 'guide') setMode('play'); openTutorials(); }); // (2.15.0) every tutorial, from the Guide too
  document.addEventListener('guide-open', () => { if (mode === 'play') { setMode('guide'); sfx.ui(); } });
  // (1.9.4) the Frostlight Festival window
  $('btn-festival').addEventListener('click', () => setMode(mode === 'festival' ? 'play' : 'festival'));
  $('btn-festival-close').addEventListener('click', () => setMode('play'));
  caseBadge();
  $('btn-journal-casebook').addEventListener('click', () => actions.toggleCasebook());
  $('case-world').addEventListener('change', (e) => {
    caseWorld = Number(e.target.value) || 0; // (0.66) 0: wherever you are
    renderCasebook();
  });
  $('case-detail').addEventListener('change', (e) => {
    settings.caseDetail = e.target.checked;
    storeSettings(settings);
    renderCasebook();
  });
  $('case-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-case]');
    if (!b) return;
    caseSel = b.dataset.case;
    renderCasebook();
  });
  // Holding Shift shows the detailed page while it is held (0.56).
  for (const kind of ['keydown', 'keyup']) {
    window.addEventListener(kind, (e) => {
      if (e.key !== 'Shift' || mode !== 'casebook' || e.repeat) return;
      caseShift = kind === 'keydown';
      renderCasebook();
    });
  }
  window.addEventListener('blur', () => {
    if (!caseShift) return;
    caseShift = false;
    if (mode === 'casebook') renderCasebook();
  });
  $('btn-journal').addEventListener('click', () => actions.toggleJournal());
  $('btn-talents').addEventListener('click', () => actions.toggleTalents());
  $('btn-help').addEventListener('click', () => toggleHelp());
  // (2.20.0) the Rankings: every hero on the server world by level or Combat Power; an online hero can be inspected from its row
  const rankings = makeRankings({
    el: $('rank-panel'), esc, classes: CLASSES, specs: SPECS,
    online: () => !!(net && net.server && net.room), send: (m) => net.room.send(m),
    pidOf: (name) => { const pl = net && net.roster ? (net.roster.players || []).find((x) => x.name === name && x.pid !== net.pid) : null; return pl ? pl.pid : null; },
    inspect: (pid) => { if (net && net.room) net.room.send({ t: 'cmd', cmd: { type: 'inspect', pid } }); },
  });
  $('btn-ranks').addEventListener('click', () => { rankings.toggle(); if (rankings.open) teach('rankings'); });
  $('btn-map').addEventListener('click', () => actions.toggleMap()); // (1.102)
  $('minimap').addEventListener('click', () => actions.toggleMap()); // (2.15.2) the minimap opens the map
  $('btn-feedback').addEventListener('click', () => openFeedback()); // (1.86) the playtest's Feedback button
  $('btn-emotes').addEventListener('click', () => { if (mode === 'play') toggleEmoteWheel(); }); // (1.13.8)
  { // (1.13.8) the Immortal-scrap check, on or off
    const ai = $('ask-imm');
    if (ai) { ai.checked = settings.askImmortalScrap !== false; ai.addEventListener('change', () => { settings.askImmortalScrap = ai.checked; storeSettings(settings); }); }
  }
  // (1.13.8) One clock for the lights that run round borders (worn cosmetics, Immortal and Eternal pieces, the Loom's
  // edges): a redrawn window made each start again from the top, so the light jumped. Every one of them is set to the
  // same start, so a redraw carries on where the light was.
  {
    const LOOPS = new Set(['cs-run', 'imm-turn', 'lm-edge', 'eternal-shine', 'eternal-glow', 'immortal', 'eter-pulse', 'eter-glint']);
    let queued = false;
    const sync = () => {
      queued = false;
      if (!document.getAnimations) return;
      for (const a of document.getAnimations()) if (a.animationName && LOOPS.has(a.animationName) && a.startTime !== 0) a.startTime = 0;
    };
    const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(sync); } });
    for (const id of ['inventory', 'tooltip', 'inspect-panel']) if ($(id)) mo.observe($(id), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  // (1.9.50) the pause menu: Settings on a page of its own, and Help
  $('btn-settings').addEventListener('click', () => { pauseView('settings'); sfx.ui(); });
  $('btn-settings-back').addEventListener('click', () => { pauseView('main'); sfx.ui(); });
  $('btn-pause-help').addEventListener('click', () => toggleHelp(true));

  // ---- (1.51) Job Advancement, shown from anywhere: what the subclass becomes, what changes, how far off it is
  function jobPeek() {
    const p = world && world.player, J = p && p.spec && JOBS[p.spec];
    if (!J) return;
    const col = '#' + J.color.toString(16).padStart(6, '0'), st = world.questState(`job_${p.spec}`);
    const master = Object.values(NPCS).find((n) => n && n.id === J.master) || NPCS[J.master] || {};
    const steps = [
      [`Reach level ${JOB_LEVEL}: it comes with the 5th Job, no trial`, p.level >= JOB_LEVEL, `you are level ${p.level}`], // (2.5.0)
    ];
    const perks = J.perks.map((k) => `<div class="job-perk"><b>${esc(k.name)}</b><span class="job-key">${esc(k.key === 'passive' ? 'Passive' : k.key)}</span><p>${esc(k.text)}</p></div>`).join('');
    $('job-peek-body').innerHTML = `<div class="job-card" style="--job:${col}"><div class="job-head"><small>Job Advancement</small><h4>${esc(SPECS[p.spec].name)} → ${esc(J.name)}</h4><em>${esc(J.blurb)}</em></div>
      <div class="job-bar"><i style="width:${Math.min(100, (p.level / JOB_LEVEL) * 100).toFixed(1)}%"></i></div>
      <ul class="need-list">${steps.map(([what, ok, has]) => `<li class="${ok ? 'met' : 'unmet'}"><i aria-hidden="true">${ok ? '\u2713' : '\u2715'}</i> ${what}${ok ? '' : ` <small>(${has})</small>`}</li>`).join('')}</ul>
      <h5 class="job-what">What changes when you advance</h5>${perks}
      <div class="job-perk all"><b>In all</b><p>A new name under yours, about a third more damage (with the above, for an average player on a boss), and ${TOKENS.job} Wish Tokens for the Wishing Shop.</p></div></div>`;
    $('job-peek').classList.remove('hidden');
  }
  document.addEventListener('job-peek', jobPeek);
  $('job-peek-close').addEventListener('click', () => $('job-peek').classList.add('hidden'));

  // ---- (1.46) The Wishing Shop: its own page, from the pause menu (sim/shop.js has the rules)
  let shopTab = 'all', shopLast = null;
  const shopState = () => (world && world.player ? (world.player.shop = cleanShop(world.player.shop)) : cleanShop(null));
  const pct = (x) => `${Math.round(x * 1000) / 10}%`;
  function prizeSwatch(z) {
    if (z.kind === 'glow') return `<span class="sw glow" style="--c:#${z.color.toString(16).padStart(6, '0')}"></span>`;
    if (z.kind === 'cursor') return `<span class="sw cur">${cursorSvg({ style: (settings.cursor && settings.cursor.style !== 'system' && settings.cursor.style) || 'ring', size: 'large', color: z.hex }).svg}</span>`;
    return `<span class="sw ttl">${esc(z.title)}</span>`;
  }
  function renderShop() {
    const S = shopState(), own = new Set(S.owned);
    $('shop-tokens').innerHTML = `<b>${S.tokens.toLocaleString()}</b> Wish Token${S.tokens === 1 ? '' : 's'}`;
    $('btn-shop-tokens').textContent = pauseShopLine(S);
    const one = $('shop-pull1'), ten = $('shop-pull10');
    one.innerHTML = `Make a wish <small>${SHOP.pull} tokens</small>`; one.disabled = S.tokens < SHOP.pull;
    ten.innerHTML = `Make ten wishes <small>${SHOP.ten} tokens (one free)</small>`; ten.disabled = S.tokens < SHOP.ten;
    const left = SHOP.pity - S.pity;
    $('shop-pity').textContent = S.tokens < SHOP.pull
      ? `You need ${SHOP.pull - S.tokens} more. Bosses give ${TOKENS.boss} (${TOKENS.big} at level 100 and beyond); every tenth level gives ${TOKENS.level10}.`
      : `An Epic or better is certain within ${left} wish${left === 1 ? '' : 'es'}.`;
    const tabs = [['all', 'Everything'], ['glow', 'Weapon glows'], ['title', 'Titles'], ['cursor', 'Cursors'], ['how', 'Odds and rules']];
    $('shop-tabs').innerHTML = tabs.map(([k, name]) => `<button type="button" data-tab="${k}" aria-pressed="${k === shopTab}">${name}${k !== 'how' ? ` <small>${PRIZES.filter((z) => (k === 'all' || z.kind === k) && own.has(z.id)).length}/${PRIZES.filter((z) => k === 'all' || z.kind === k).length}</small>` : ''}</button>`).join('');
    for (const b of $('shop-tabs').children) b.addEventListener('click', () => { shopTab = b.dataset.tab; renderShop(); });
    const grid = $('shop-grid');
    if (shopTab === 'how') {
      grid.className = 'shop-grid how';
      grid.innerHTML = `<div class="shop-how">
        <h3>What a wish can bring</h3>
        <table><thead><tr><th>Rarity</th><th>Chance</th><th>Prizes</th><th>If you own it already</th></tr></thead><tbody>${SHOP_RARITIES.map((r) => `<tr class="r-${r}"><td>${RARITY_NAME[r]}</td><td>${pct(SHOP.odds[r])}</td><td>${PRIZES.filter((z) => z.rarity === r).length}, each as likely as the next</td><td>${SHOP.dupe[r]} tokens back</td></tr>`).join('')}</tbody></table>
        <p>An Epic or a Legendary is certain by your ${SHOP.pity}th wish without one (then ${pct(SHOP.odds.legend / (SHOP.odds.legend + SHOP.odds.epic))} of those are the Legendary). The count carries over between visits.</p>
        <h3>Where Wish Tokens come from</h3>
        <p>Only from playing: ${TOKENS.boss} for a boss beaten, ${TOKENS.big} for a boss of level 100 and beyond, ${TOKENS.level10} for every tenth level a hero reaches, ${TOKENS.job} for a Job Advancement. They cannot be bought, here or anywhere, and neither can a wish.</p>
        <h3>What the shop sells</h3>
        <p>Looks: weapon glows (choose one on the gear screen), titles (under your name) and cursor colours (Settings, Cursor). The glow and the title you wear each give a little, written on every card: common ones a filler stat (health, attack speed, ability haste), rarer ones attack, crit chance or crit damage, and the Legendary glow +25% attack. You wear one glow and one title at a time. Glows and titles earned by deeds give something too: the harder the deed, the stronger. Tokens and prizes belong to your account, so every hero has them.</p>
      </div>`;
    } else {
      grid.className = 'shop-grid';
      const list = PRIZES.filter((z) => shopTab === 'all' || z.kind === shopTab).sort((a, b) => SHOP_RARITIES.indexOf(b.rarity) - SHOP_RARITIES.indexOf(a.rarity));
      grid.innerHTML = list.map((z) => `<article class="prize r-${z.rarity}${own.has(z.id) ? ' owned' : ''}" title="${esc(z.note)}">${prizeSwatch(z)}<b>${esc(z.name)}</b><span class="rar">${RARITY_NAME[z.rarity]}</span>${prizePower(z) ? `<span class="pow">${prizePower(z)}</span>` : ''}<span class="has">${own.has(z.id) ? 'Yours' : 'Not yet'}</span></article>`).join('');
    }
    $('shop-foot').textContent = `Common ${pct(SHOP.odds.common)} · Rare ${pct(SHOP.odds.rare)} · Epic ${pct(SHOP.odds.epic)} · Legendary ${pct(SHOP.odds.legend)}. A worn glow or title gives a little (see Odds and rules). Tokens are earned by playing and cannot be bought.`;
    const res = $('shop-result');
    if (shopLast) {
      res.innerHTML = shopLast.results.map((r, i) => { const z = PRIZE_BY_ID[r.id]; return z ? `<article class="prize got r-${r.rarity}" style="--i:${i}">${prizeSwatch(z)}<b>${esc(z.name)}</b><span class="rar">${RARITY_NAME[r.rarity]}</span><span class="has">${r.dupe ? `Already yours: ${r.back} tokens back` : 'New'}</span></article>` : ''; }).join('');
    } else res.innerHTML = '<p class="shop-note">Your prizes will show here.</p>';
  }
  function toggleShop(on) {
    const el = $('shop');
    if (!el) return;
    el.classList.toggle('hidden', !on);
    if (on) { shopLast = null; renderShop(); $('shop-close').focus(); }
  }
  function shopWish(n) {
    const well = $('shop-well');
    well.classList.remove('go'); void well.offsetWidth; well.classList.add('go');
    applyNow({ type: 'shopPull', n });
    renderShop();
  }
  $('btn-shop').addEventListener('click', () => toggleShop(true));
  // ---- (1.69) Fishing, in the hand. Ko Ko: "need better controls, UI for fishing and fishing journal. Would like images
  // of fishes to make it more immersive." A bar that shows the bite as it runs, with the perfect hook marked on it;
  // Space (or a click) hooks, and for a while after a catch Space casts again; and a card for what came up.
  let fishAgain = 0;
  /** A fish's picture: its painting (fish/<id>.webp) over the game's own drawing of it, which shows if there is no painting. */
  const fishPic = (id) => `${fishSvg(id)}<img src="fish/${id}.webp" alt="" loading="lazy" onerror="this.remove()">`;
  function fishHud(state, ev) {
    let el = $('fish-hud');
    if (!state) { if (el) el.className = ''; return; }
    if (!el) { el = document.createElement('div'); el.id = 'fish-hud'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    cancelAnimationFrame(fishHud.raf);
    if (state === 'wait') el.innerHTML = '<div class="fh-text"><b>Waiting for a bite</b><small>Watch the float. Walk away to bring the line in.</small></div><div class="fh-bar wait"><u></u></div>';
    else {
      // a pull: the gold is this pull's sweet spot, and the marker moves this pull's way (sim/fishing.js pullPos)
      const fight = ev.stage > 0, dots = ev.of > 1 ? `<span class="fh-dots">${Array.from({ length: ev.of }, (_, i) => `<i class="${i < ev.stage ? 'done' : i === ev.stage ? 'now' : ''}"></i>`).join('')}</span>` : '';
      el.innerHTML = `<div class="fh-text"><b>${fight ? (ev.stage + 1 >= ev.of ? 'Land it!' : 'It fights!') : 'Hook it!'}</b>${dots}<small><kbd>Space</kbd> or click · <span class="fh-g">gold: good</span> · <span class="fh-p">white: perfect</span>${fight ? ' · two misses and it is gone' : ''}</small></div><div class="fh-bar pull"><i style="left:${(ev.zone[0] * 100).toFixed(1)}%;width:${((ev.zone[1] - ev.zone[0]) * 100).toFixed(1)}%"></i>${ev.best ? `<em style="left:${(ev.best[0] * 100).toFixed(1)}%;width:${((ev.best[1] - ev.best[0]) * 100).toFixed(1)}%"></em>` : ''}<u></u></div><div class="fh-grade"></div>`;
      const mark = el.querySelector('u'), t0 = performance.now();
      const step = () => { const f = (performance.now() - t0) / (ev.secs * 1000); mark.style.left = `calc(${(pullPos(ev.kind, f) * 100).toFixed(2)}% - 3px)`; if (f < 1) fishHud.raf = requestAnimationFrame(step); };
      step();
    }
    el.className = 'on ' + state;
  }
  // (1.71.4) Ko Ko: "the fishing rating (bad, good, perfect) should pop up as the fish is caught not just small words on the
  // side. otherwise, how can the player know if the game registered it well or not?". Every press throws its grade up
  // big over the fishing bar, with a burst; click it away (as every pop-up).
  // (1.71.4) Ko Ko: "make sure popups like the fishes caught and every other pop up can be dismissed by clicking on them with
  // a mouse (pop the bubbles)". A click on any pop-up (the catch card, the grade, the big banner and the rare one, the
  // hint, a speech bubble, a boss's line, the wyrm's catch prompt) pops it like a bubble, and the click goes no further
  // (it does not walk you there).
  const POP_SEL = '#fish-card.on, #fish-grade-pop.on, #banner.show, #hint:not(.hidden), .say-bubble, #boss-say.show, #wyrm-prompt.on';
  function popAway(el) {
    if (!el || el.classList.contains('popped')) return;
    el.classList.add('popped');
    sfx.tone && sfx.tone(1320, 0.06, { type: 'sine', vol: 0.05 });
    setTimeout(() => {
      el.classList.remove('popped', 'on', 'show');
      if (el.id === 'hint') el.classList.add('hidden');
      if (el.id === 'banner') hud.rareUntil = 0;
      if (el.classList.contains('say-bubble')) { el.style.display = 'none'; for (const b of hud.bubbles || []) if (b.el === el) b.left = 0; }
    }, 200);
  }
  document.addEventListener('mousedown', (e) => {
    const el = e.target && e.target.closest ? e.target.closest(POP_SEL) : null;
    if (!el || popTooSoon(el)) return; // (1.73) in its first second it cannot be clicked away
    // (1.74.33) Ko Ko: "sometimes clicking in the space where notifications happens, can dismiss notification bubbles that
    // were not even there before clicking": a bubble that had faded out (still in the page, see-through) caught the
    // click and popped into view as it went. Only one you can see is popped; through a faded one the click goes on.
    // (1.105.2) Ko Ko: "some of the inputs don't register" (right-clicks bobbing back and forth, on any map). "Goes on"
    // was not true: the game listens on the canvas, and a click whose target is the faded pop-up never reached it. Most
    // often the region or Haven banner, faded but still on the page, over the middle of the screen above the hero. Now
    // the click is handed to the game: through a faded one, and (a right-click) through one still showing, which pops
    // as the hero walks: a move is never eaten by a notice.
    const toGame = () => { if (mode === 'play' && input && input.onMouseDown) input.onMouseDown(e); };
    { const cs = getComputedStyle(el); if (+cs.opacity < 0.2 || cs.visibility === 'hidden' || el.getBoundingClientRect().width < 2) { toGame(); return; } }
    e.preventDefault(); e.stopImmediatePropagation(); popAway(el);
    if (e.button === 2) toGame();
  }, true);
  function gradePop(grade) {
    let el = $('fish-grade-pop');
    if (!el) { el = document.createElement('div'); el.id = 'fish-grade-pop'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = { bad: 'Bad', good: 'Good!', perfect: 'Perfect!' }[grade] || '';
    el.className = grade; void el.offsetWidth; el.classList.add('on');
    clearTimeout(gradePop.t); gradePop.t = setTimeout(() => el.classList.remove('on'), 900);
  }
  function fishCard(c) {
    let el = $('fish-card');
    if (!el) { el = document.createElement('div'); el.id = 'fish-card'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    if (c.chest) el.innerHTML = `<div class="fc-body"><b style="color:#ffd98a">A waterlogged chest</b><span>${c.chest === 'gilded' ? 'Gilded, and heavy.' : 'Something for your trouble.'}</span><small><kbd>Space</kbd> cast again</small></div>`;
    else {
      const { K, ev, pay } = c, col = FISH_COLOR[ev.rarity];
      const tags = [ev.first ? '<em class="new">New in the journal</em>' : '', ev.record && !ev.first ? '<em>Your longest</em>' : ''].join('');
      const gr = ev.grade || (ev.perfect ? 'perfect' : 'good'), grade = `<div class="fc-grade ${gr}">${{ perfect: 'Perfect catch', good: 'Good catch', bad: 'Rough catch' }[gr]}</div>`; // (1.71.4)
      el.innerHTML = `${grade}<div class="fc-pic">${fishPic(K.id)}</div><div class="fc-body"><b style="color:${col}">${esc(ev.name)}</b><span>${FISH_RARITY[ev.rarity]} · ${ev.cm} cm</span>${tags ? `<p>${tags}</p>` : ''}<span class="fc-pay">${esc(pay)}${ev.first ? ` · ${esc(powerText(fishStat(K)))} for good` : ''}</span><small><kbd>Space</kbd> cast again</small></div>`;
      el.style.setProperty('--c', col);
    }
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); popFresh(el);
    clearTimeout(fishCard.t); fishCard.t = setTimeout(() => el.classList.remove('on'), 5000);
  }
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat || mode !== 'play' || !world || !world.player || world.player.dead) return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; // (1.86) a space typed in a box (feedback, a name) is a space
    const p = world.player;
    if (p.fishing) { e.preventDefault(); e.stopImmediatePropagation(); if (p.fishing.state === 'bite' || p.fishing.state === 'fight') applyNow({ type: 'fish' }); return; }
    const near = performance.now() < fishAgain && world.interactable ? world.interactable() : null;
    if (near && near.kind === 'pool') { e.preventDefault(); e.stopImmediatePropagation(); applyNow({ type: 'fish' }); }
  }, true);
  window.addEventListener('mousedown', (e) => {
    const p = world && world.player;
    if (mode !== 'play' || !p || !p.fishing || (p.fishing.state !== 'bite' && p.fishing.state !== 'fight') || !e.target || e.target.tagName !== 'CANVAS') return;
    e.preventDefault(); e.stopImmediatePropagation(); applyNow({ type: 'fish' }); // any click hooks it: no need to find the pool with the pointer
  }, true);
  // ---- (1.66) The fishing journal (sim/fishing.js)
  const myPid = () => (net ? net.pid : world && world.cur ? world.cur.pid : 0);
  function renderFishbook() {
    const p = world.player, J = world.fishState ? world.fishState(p) : { caught: {}, casts: 0 }, P = journalPower(J);
    const here = world.map && FISH_WATER[world.map.id], pools = world.pools ? world.pools().length : 0;
    $('fishbook-now').innerHTML = `<div class="roost-hunt"><div class="roost-plums"><b>${P.n}</b> of ${FISHES.length} kinds<small>${P.n ? `For good: ${esc(powerText(P))}` : 'Each kind caught for the first time gives a little for good.'}</small></div><div class="roost-track" style="--c:#4aa8ff"><b>${here ? `${esc(WATER_NAME[here])} here` : 'No pool on this map'}</b><span>${here ? `${pools} pool${pools === 1 ? '' : 's'}: the blue dots on the minimap` : 'Pools are on the road maps, in Haven and in the Wishkeep'}</span><small>Stand by a pool and right-click it to cast. When the float dips, press Space (or click) while the marker is on the bar: in the gold it is a perfect hook, and rarer fish come ${FISH.perfectBy}× as often. A heavy fish fights: one or two more pulls, each of which must be in the gold. ${J.casts.toLocaleString()} casts so far.</small></div></div>`;
    const waters = [...Object.keys(WATER_NAME), null];
    $('fishbook-grid').innerHTML = waters.map((wt) => {
      const maps = wt ? Object.keys(FISH_WATER).filter((m) => FISH_WATER[m] === wt).map((m) => (MAPS[m] ? MAPS[m].name : m)) : [];
      return `<h3 class="fish-water${wt && wt === here ? ' here' : ''}">${wt ? esc(WATER_NAME[wt]) : 'Any pool'} <small>${wt ? esc(maps.join(', ')) : 'rare everywhere'}</small></h3>` + FISHES.filter((K) => K.water === wt).map((K) => {
        const got = J.caught[K.id], c = FISH_COLOR[K.rarity], odds = FISH.odds[['common', 'rare', 'epic', 'mythic', 'immortal'][K.rarity]] / (K.rarity === 0 ? 2 : 1);
        return `<article class="roost-card fish-card${got ? '' : ' unmet'}" style="--c:${c}"><div class="fish-pic">${fishPic(K.id)}</div><header><span class="roost-dot" style="--c:${c}"></span><b>${got || K.rarity < 3 ? esc(K.name) : '???'}</b><small>${FISH_RARITY[K.rarity]}</small></header><p>${got ? esc(K.text) : K.map ? `Only in ${esc(MAPS[K.map] ? MAPS[K.map].name : K.map)}.` : `About ${odds >= 1 ? Math.round(odds) : odds} in 100 casts.`}</p><p class="roost-ad">${got ? `${esc(powerText(fishStat(K)))} for good` : `First catch: ${esc(powerText(fishStat(K)))} for good, ${FISH.tokens[K.rarity]} Wish Token${FISH.tokens[K.rarity] === 1 ? '' : 's'}`}</p><p class="roost-where">${got ? `Caught ${got[0].toLocaleString()} · longest ${got[1]} cm` : `${K.cm[0]} to ${K.cm[1]} cm`}${FISH.plums[K.rarity] ? ` · ${FISH.plums[K.rarity]} Ember Plum${FISH.plums[K.rarity] === 1 ? '' : 's'} each` : ''}</p></article>`;
      }).join('');
    }).join('');
  }
  // (1.71.1) the credits page, from the title screen or the pause menu; Esc (data-esc) or Back closes it
  function toggleCredits(open) {
    const el = $('credits'); if (!el) return;
    if (open && !$('credits-list').firstChild) {
      const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      $('credits-list').innerHTML = GAME_CREDITS.map((s) => `<section class="credits-sec"><h3>${e(s.title)}</h3>${s.note ? `<p class="credits-note">${e(s.note)}</p>` : ''}<ul class="${s.items.length > 8 ? 'credits-cols' : ''}">${s.items.map((c) => `<li>${c.link ? `<a href="${e(c.link)}" target="_blank" rel="noopener">${e(c.name)}</a>` : `<b>${e(c.name)}</b>`}${c.by ? ` <span class="credits-by">by ${e(c.by)}</span>` : ''}${c.licence ? ` <span class="credits-lic">${e(c.licence)}</span>` : ''}${c.what ? `<small>${e(c.what)}</small>` : ''}</li>`).join('')}</ul></section>`).join('');
    }
    el.classList.toggle('hidden', !open);
    if (open) $('credits-close').focus();
  }
  $('btn-title-credits').addEventListener('click', () => toggleCredits(true));
  // (2.14.17) What's new: the newest releases' notes, from the title screen and the pause menu; the title's button is
  // marked while there are notes this browser has not opened
  let notesLoaded = false;
  function toggleNotes(open) {
    const el = $('notes'); if (!el) return;
    el.classList.toggle('hidden', !open);
    if (!open) return;
    $('notes-close').focus();
    settings.notesSeen = BUILT; storeSettings(settings); $('btn-title-notes').classList.remove('fresh');
    if (notesLoaded) return;
    fetch('notes.json').then((r) => r.json()).then((notes) => {
      notesLoaded = true;
      const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      const md = (t) => e(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
      $('notes-list').innerHTML = notes.map((n) => `<section class="credits-sec"><h3>${e(n.title)} <small>${e(n.version)}</small></h3><ul>${n.items.map((i) => `<li>${md(i)}</li>`).join('')}</ul></section>`).join('');
    }).catch(() => { $('notes-list').textContent = 'The notes could not be loaded.'; });
  }
  $('btn-title-notes').addEventListener('click', () => toggleNotes(true));
  $('btn-pause-notes').addEventListener('click', () => toggleNotes(true));
  $('notes-close').addEventListener('click', () => toggleNotes(false));
  if (settings.notesSeen && BUILT && settings.notesSeen !== BUILT) $('btn-title-notes').classList.add('fresh');
  else if (!settings.notesSeen && BUILT) { settings.notesSeen = BUILT; storeSettings(settings); } // (a new player starts from here)
  $('btn-pause-credits').addEventListener('click', () => toggleCredits(true));
  $('credits-close').addEventListener('click', () => toggleCredits(false));
  function toggleFishbook(open) { const el = $('fishbook'); if (!el) return; el.classList.toggle('hidden', !open); if (open) { renderFishbook(); $('fishbook-close').focus(); } }
  $('btn-fishbook').addEventListener('click', () => toggleFishbook(true));
  // (1.74.15) The Glossary (ui/glossary.js): Ko Ko, "a page where players can understand all the terms again if they
  // forget or return to the game after a while". From the pause menu and the Help page; Esc (data-esc) or Back closes it.
  function toggleGlossary(open) {
    const el = $('glossary'); if (!el) return;
    el.classList.toggle('hidden', !open);
    if (!open) return;
    $('glossary-body').innerHTML = glossaryPage(world);
    const f = $('glossary-find'); f.value = ''; filterGlossary($('glossary-body'), '');
    f.focus();
  }
  $('btn-glossary').addEventListener('click', () => toggleGlossary(true));
  $('btn-pause-tuts').addEventListener('click', () => openTutorials()); // (2.6.3)
  // (2.6.8) the desktop app: Quit, from the game's own menu. Steam's review: "players must be able to quit from an
  // in-game menu". Online, the hero is saved by the server as the window goes; offline there is no desktop play.
  $('btn-pause-quit').classList.toggle('hidden', !DESKTOP);
  $('btn-pause-quit').addEventListener('click', () => { try { if (world && world.mode === 'explore' && !net) persist(); } catch (e) { /* closing anyway */ } window.close(); });
  // ------------------------------------------------------- (1.74.23) the Practice Yard (sim/practice.js)
  // Ko Ko: "its really hard for me to try out all the unlockable skills/ awakened skills to review. I also don't want
  // to cheat my account ... still need ways to check if the new skills are good or not". Entered from the title
  // (or the menu, which goes to the title first); a world of its own, made from a copy of the save; on leaving, the
  // account in memory is put back as it was and the hero's own world is made again from the save.
  let practiceSnap = null, practicePick = { cls: settings.cls, spec: null }, practiceAsked = false;
  function openPracticeChooser() {
    const el = $('practice'); if (!el) return;
    const draw = () => {
      $('practice-classes').innerHTML = CLASS_IDS.map((c) => `<button type="button" data-cls="${c}" class="${c === practicePick.cls ? 'on' : ''}">${CLASSES[c].name}</button>`).join('');
      const specs = specsFor(practicePick.cls);
      if (!specs.includes(practicePick.spec)) { const s0 = loadSave(practicePick.cls); practicePick.spec = s0 && specs.includes(s0.spec) ? s0.spec : specs[0]; }
      $('practice-specs').innerHTML = specs.map((sp) => `<button type="button" data-spec="${sp}" class="${sp === practicePick.spec ? 'on' : ''}">${SPECS[sp].name}</button>`).join('');
    };
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cls) { practicePick.cls = b.dataset.cls; practicePick.spec = null; draw(); }
      else if (b.dataset.spec) { practicePick.spec = b.dataset.spec; draw(); }
    };
    draw();
    el.classList.remove('hidden');
  }
  function enterPractice() {
    $('practice').classList.add('hidden');
    if (world && world.practice) return;
    if (mode !== 'title') persist();
    practiceSnap = JSON.stringify(account);
    practiceOn = true;
    const { cls, spec } = practicePick;
    world = makeWorld({ save: practiceSave(loadSave(cls) || { cls }, cls, spec), cls, mode: 'arena', practice: true });
    renderer.setEnvironment('arena');
    resetViews();
    sfx.unlock();
    setMode('play');
    drawPracticeBar();
    hud.banner('The Practice Yard', 'Nothing here is saved or counts. Bring in what you like from the bar at the top.');
  }
  function leavePractice() {
    if (!world || !world.practice) return;
    $('practice-bar').classList.add('hidden');
    $('practice-panel').classList.add('hidden'); // (1.74.26)
    if (practiceSnap) { const was = JSON.parse(practiceSnap); for (const k of Object.keys(account)) delete account[k]; Object.assign(account, was); }
    practiceSnap = null;
    practiceOn = false;
    save = loadSave(charKey()) || save;
    world = makeWorld({ save });
    renderer.setEnvironment('arena');
    resetViews();
    setMode('title');
  }
  function drawPracticeBar() {
    const bar = $('practice-bar'); if (!bar) return;
    bar.classList.toggle('hidden', !(world && world.practice));
    if (!world || !world.practice) return;
    const bs = $('practice-boss');
    if (bs.options.length < 2) for (const [k, n] of practiceBosses()) { const o = document.createElement('option'); o.value = k; o.textContent = n; bs.appendChild(o); }
    $('practice-god').checked = !!world.practice.god;
    $('practice-nocd').checked = !!world.practice.noCd;
    if (!$('practice-panel').classList.contains('hidden')) renderPracticePanel();
  }
  /**
   * (1.74.26) The yard's panel. Ko Ko: "the practice yard needs an button to open UI to unlock/ enable all skills or
   * obtain skill awakenings and other altered skills (like setting job advancement levels), which is the key idea of
   * this mode", "should also support class change/ subclass change", and "skills affected by job advancements should
   * also be differentiated (With relevant info in the description)".
   */
  function renderPracticePanel() {
    if (!world || !world.practice) return;
    const w = world, p = w.player, J = p.spec && JOBS[p.spec], jobOn = !!(w.jobOn && w.jobOn());
    const col = J ? '#' + J.color.toString(16).padStart(6, '0') : '#ffd25a';
    const perksOf = (k) => (J ? J.perks.filter((x) => x.key && x.key !== 'passive' && x.key.toLowerCase() === k) : []);
    const btn = (attr, on, text) => `<button type="button" ${attr}${on ? ' class="on"' : ''}>${text}</button>`;
    const order = ['q', 'z', 'e', 'x', 'w', 'c', 'r', 'b1', 'b2', 'b3', 'en1', 'en2', 'd', 'f', 'p1', 'p2', 'p3']; // (1.75) and X and C
    const slots = [...order.filter((k) => w.kit[k] && w.kit[k].name), ...Object.keys(w.kit).filter((k) => !order.includes(k) && w.kit[k] && w.kit[k].name)];
    const skill = (k) => {
      const d = w.kit[k], pk = perksOf(k), key = slotKey(k), r = p.ranks[k]; /* (skills rework) its own level */
      return `<div class="pr-skill${pk.length ? ' job' : ''}" style="--job:${col}"><b>${esc(d.name)}</b><span>${key ? `${esc(key)} · ` : ''}${d.passive ? 'passive' : d.rankOf ? `grows with ${esc((w.kit[d.rankOf] || {}).name || d.rankOf)}` : `rank ${r || 1}`}${w.abilityUnlocked(k) ? '' : ' · locked'}</span>${pk.map((x) => `<span class="pr-perk">★ ${jobOn ? `${esc(J.name)}: ` : 'At Job Advancement: '}${esc(x.name)}. ${esc(x.text)}</span>`).join('')}</div>`;
    };
    const limitOn = !!w.practice.limit;
    $('practice-panel-body').innerHTML =
      `<div class="pr-sec">Class <small>a new yard for that class's hero</small></div><div class="pr-row">${CLASS_IDS.map((c) => btn(`data-ppcls="${c}"`, c === w.cls, esc(CLASSES[c].name))).join('')}</div>`
      + `<div class="pr-sec">Subclass</div><div class="pr-row">${specsFor(w.cls).map((sp) => btn(`data-ppspec="${sp}"`, sp === p.spec, esc(SPECS[sp].name))).join('')}</div>`
      + (J ? `<div class="pr-sec">Job Advancement <small>${esc(J.name)}: the skills it remakes are marked ★</small></div><div class="pr-row">${btn(`data-ppjob="0"`, !jobOn, 'Not advanced')}${btn(`data-ppjob="1"`, jobOn, `Advanced: ${esc(J.name)}`)}</div><p class="pr-note">${J.perks.map((x) => `<b>${esc(x.name)}</b> (${x.key === 'passive' ? 'always on' : esc((w.kit[x.key.toLowerCase()] || {}).name || x.key)}): ${esc(x.text)}`).join('<br>')}</p>` : '')
      + `<div class="pr-sec">Form and Dimension Step</div><div class="pr-row">${p.spec ? btn(`data-ppform="${p.form ? 0 : 1}"`, !!p.form, p.form ? 'In the form (press to leave it)' : 'Take the form') : ''}${btn(`data-pplimit="${limitOn ? 0 : 1}"`, limitOn, limitOn ? 'Dimension Step (V) open' : 'Open Dimension Step (V)')}${limitOn ? '<button type="button" data-pplimitfill>Fill its gauge</button>' : ''}</div>`
      + `<div class="pr-sec">Skill ranks <small>every skill opens at level 100; here at level ${p.level}</small></div><div class="pr-row">${[1, 3, CONFIG.MAX_RANK].map((n) => `<button type="button" data-ppranks="${n}">${n === CONFIG.MAX_RANK ? `All at rank ${n} (the most)` : `All at rank ${n}`}</button>`).join('')}</div>`
      + `<div class="pr-sec">Your skills now</div><div class="pr-skills">${slots.map(skill).join('')}</div>`
      + `<div class="pr-sec">Skill Awakenings <small>four for each subclass, earned by feats; here, all of them at once</small></div><div class="pr-row">${btn(`data-ppawaken="0"`, !(w.practice && w.practice.awaken), 'As earned')}${btn(`data-ppawaken="1"`, !!(w.practice && w.practice.awaken), 'All awakened')}</div>`;
  }
  function togglePracticePanel(open) {
    const el = $('practice-panel'); if (!el) return;
    el.classList.toggle('hidden', !open);
    if (open) renderPracticePanel();
  }
  /** (1.74.26) Another class in the yard: a new yard world for that class's hero (still a copy; nothing is saved). */
  function switchPracticeClass(cls) {
    if (!world || !world.practice || cls === world.cls || !CLASSES[cls]) return;
    const specs = specsFor(cls), s0 = loadSave(cls);
    practicePick = { cls, spec: s0 && specs.includes(s0.spec) ? s0.spec : specs[0] };
    const keep = { god: world.practice.god, noCd: world.practice.noCd };
    world = makeWorld({ save: practiceSave(loadSave(cls) || { cls }, cls, practicePick.spec), cls, mode: 'arena', practice: true });
    Object.assign(world.practice, keep);
    resetViews();
    drawPracticeBar();
  }
  /** (1.74.26) A training dummy where the cursor is (in the yard, never outside it). */
  let practiceCursor = null;
  function practiceDummy() {
    if (!world || !world.practice) return;
    const g = practiceCursor ? renderer.screenToGround(practiceCursor.x, practiceCursor.y) : input.ground();
    applyNow(g ? { type: 'practice', do: 'dummy', x: g.x, z: g.z } : { type: 'practice', do: 'dummy' });
  }
  // (the cursor's last place over the yard itself, not over its bar or panel: the bar's Dummy button uses it too)
  window.addEventListener('mousemove', (e) => { if (world && world.practice && !(e.target && e.target.closest && e.target.closest('#practice-bar, #practice-panel'))) practiceCursor = { x: e.clientX, y: e.clientY }; });
  // ------------------------------------------------------- (2.12.0) the Test Realm (sim/realm.js, ui/realm.js)
  // Ko Ko: "proper testing environments so i can check what you add quickly but also as if i were an actual player (for
  // things like power progression)". From the title on a copy of the game (never the live site, never online). Its hero
  // and account live in a store of their own (storeSave / storeAccount above); the real account in memory is put back
  // as it was on the way out, whichever way that is (setMode, any menu screen).
  let realmPick = { cls: settings.cls || 'warrior', spec: null, level: 15, gear: 'typical', story: true };
  let realmSnap = null, realmRun = null, realmButton = false;
  let realmTryNow = null, realmNoteShut = false; // (2.15.3) the entry being tried: its note stays on screen while you play
  realmMeta = () => (realmRun ? { played: realmRun.played, levels: realmRun.levels.slice(-200) } : {});
  function openRealm() {
    const el = $('realm'); if (!el) return;
    if (net) { hud.feedText('The Test Realm is played offline: leave the server first.'); return; }
    const draw = () => {
      const kept = realmLoad(), ks = kept && kept.save;
      $('realm-body').innerHTML = realmSetupHtml(realmPick, ks && ks.cls ? { cls: ks.cls, spec: ks.spec, level: ks.level || 1, played: kept.played || 0 } : null);
    };
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const read = () => { realmPick.level = Math.max(1, Math.min(CONFIG.MAX_LEVEL, Math.floor(Number($('realm-level').value)) || 1)); realmPick.spec = $('realm-spec').value || null; realmPick.gear = $('realm-gear').value; realmPick.story = $('realm-story').checked; };
      if (b.dataset.rcls) { read(); realmPick.cls = b.dataset.rcls; realmPick.spec = null; draw(); }
      else if (b.dataset.tried) { markRealmTried(b.dataset.tried); draw(); } // (2.15.0)
      else if (b.dataset.try) {
        const t = TRY_NEW.find((x) => x.id === b.dataset.try); if (!t) return;
        realmMake({ cls: t.cls, spec: t.spec || null, level: t.level, gear: t.gear || 'typical', story: true }, t);
      } else if (b.dataset.rl === 'make') { read(); realmMake(realmPick); }
      else if (b.dataset.rl === 'continue') { const kept = realmLoad(); if (kept && kept.save) enterRealm(kept.save, kept); }
    };
    draw();
    el.classList.remove('hidden');
  }
  function realmMake(pick, tryIt = null) {
    let hero;
    try { hero = realmHero(Object.assign({}, pick, { seed: (Date.now() & 0xffff) + 1 })); } catch (err) { console.error(err); hud.feedText('That hero could not be made: ' + err.message); return; }
    // a new hero, a new account (its gold what the hero earned on the way), a new record
    const meta = { account: { gold: hero.gold || 0, tickets: CONFIG.START_TICKETS }, tutSeen: [], played: 0, levels: [{ lv: hero.level, took: null, how: 'made here' }], exp: 1, made: { cls: pick.cls, level: pick.level, gear: pick.gear, try: tryIt ? tryIt.id : null } };
    try { localStorage.setItem(REALM_KEY, JSON.stringify(Object.assign({ save: hero }, meta))); } catch { /* a private window: kept for this visit */ }
    try { localStorage.removeItem('afterwish-expedition-v1-realm'); } catch { /* a private window */ } // a new test hero starts a new camp
    enterRealm(hero, meta, tryIt);
  }
  function enterRealm(hero, meta, tryIt = null) {
    if (net || realmOn || (world && world.practice)) return;
    $('realm').classList.add('hidden');
    if (mode !== 'title') persist();
    realmSnap = { account: JSON.stringify(account), save, cls: settings.cls };
    settings.cls = hero.cls; // (the world is made for this class; put back on the way out)
    realmOn = true;
    hallMute(true);
    const was = (meta && meta.account) || { gold: 0, tickets: CONFIG.START_TICKETS };
    for (const k of Object.keys(account)) delete account[k];
    Object.assign(account, JSON.parse(JSON.stringify(was)));
    account.casebook = Casebook.freshBook(account.casebook); // (as the account is made ready at the start)
    if (!Array.isArray(account.signs)) account.signs = [];
    save = Object.assign({}, hero, { testHero: true, realm: true }, (tryIt && tryIt.savePatch) || {}); // (2.16.2) an entry may start a hero further along (Echo Depth: depths open)
    realmRun = { at: 0, played: (meta && meta.played) || 0, lvPlayed: (meta && meta.played) || 0, real: 0, lvReal: 0, mixed: false, levels: ((meta && meta.levels) || []).slice() };
    startExplore(true);
    realmRun.at = world.time;
    realmTryNow = tryIt || (meta && meta.made && meta.made.try ? TRY_NEW.find((x) => x.id === meta.made.try) || null : null);
    if (tryIt && tryIt.map && MAPS[tryIt.map]) world.goMap(tryIt.map, null); // (2.16.0) an entry that starts somewhere (a boss's room)
    if (tryIt && tryIt.cmd) later(600, () => applyNow(tryIt.cmd)); // (2.16.0) an entry that starts by doing something (into the Gauntlet)
    realmNoteShut = false;
    drawRealmBar();
    hud.banner('The Test Realm', tryIt ? tryIt.look : 'A test hero, kept apart from yours. The bar at the top has the EXP rate, levels, gear and the power panel (F7).');
  }
  function leaveRealm() {
    if (!realmOn) return;
    realmTick();
    try { if (world && world.player && !world.practice) realmKeep(Object.assign({ save: world.toSave(), account: JSON.parse(JSON.stringify(account)) }, realmMeta())); } catch { /* kept as it last was */ }
    realmOn = false;
    hallMute(false);
    $('realm-bar').classList.add('hidden');
    $('realm-power').classList.add('hidden');
    $('realm-note').classList.add('hidden'); realmTryNow = null; // (2.15.3)
    if (realmSnap) {
      const a = JSON.parse(realmSnap.account);
      for (const k of Object.keys(account)) delete account[k];
      Object.assign(account, a);
      save = realmSnap.save;
      settings.cls = realmSnap.cls;
    }
    realmSnap = null; realmRun = null;
    world = makeWorld({ save });
  }
  /** Play time in the realm, and that time at the rate it was played (what it would have been at ×1). */
  function realmTick() {
    if (!realmRun || !world || !world.realm) return;
    if (world.time < realmRun.at) realmRun.at = world.time;
    const dt = world.time - realmRun.at;
    realmRun.at = world.time;
    realmRun.played += dt;
    realmRun.real += dt * world.realm.exp;
  }
  function realmLevel(ev) {
    if (!realmRun) return;
    realmTick();
    const took = realmRun.played - realmRun.lvPlayed, real = realmRun.real - realmRun.lvReal;
    realmRun.levels.push(realmButton ? { lv: ev.level, took: null, how: 'Level button' } : { lv: ev.level, took, real, mixed: realmRun.mixed });
    realmRun.lvPlayed = realmRun.played; realmRun.lvReal = realmRun.real; realmRun.mixed = false;
  }
  function realmSaw(ev) {
    if (ev.what === 'cd') { realmKeep({ cd: ev.n }); hud.feedText(ev.n === 1 ? 'Cooldowns as a player has them.' : ev.n === 0 ? 'No cooldowns: the power panel is not a player\'s numbers now.' : ev.n === -1 ? 'Q never waits now (mana is still paid): your main attack as a MapleStory mobbing skill. Try a pack with it.' : 'Short cooldowns (a quarter): the power panel is not a player\'s numbers now.'); }
    else if (ev.what === 'exp') { realmKeep({ exp: ev.n }); hud.feedText(ev.n === 1 ? 'EXP as a player earns it.' : `EXP ×${ev.n}: the power panel still shows what a player at ×1 would take.`); }
    else if (ev.what === 'level') hud.feedText(`Level ${ev.level}.`);
    else if (ev.what === 'heal') hud.feedText('Full again.');
    else if (ev.what === 'clearLog') hud.feedText('Counting from now.');
    drawRealmBar();
  }
  function drawRealmBar() {
    const bar = $('realm-bar'); if (!bar) return;
    const on = realmOn && world && world.realm;
    bar.classList.toggle('hidden', !on);
    // (2.15.3) Ko Ko: "keep the comments from test realm visible even after going into the game. Makes it easier to
    // rmb what to test going in." The entry's note sits under the bar until hidden; "What to try" brings it back.
    const note = $('realm-note'), T = on && realmTryNow;
    note.classList.toggle('hidden', !T || realmNoteShut);
    bar.querySelector('[data-rb="note"]').classList.toggle('hidden', !T || !realmNoteShut);
    if (T && note.dataset.id !== T.id) {
      note.dataset.id = T.id;
      note.innerHTML = `<header><b>${esc(T.name)}</b><button type="button" data-rb="noteShut" class="ghost" aria-label="Hide the note" title="Hide (the bar's What to try brings it back)">&times;</button></header><p>${esc(T.look)}</p>`;
    }
    if (!on) return;
    for (const b of bar.querySelectorAll('[data-rb="exp"]')) b.classList.toggle('on', Number(b.dataset.n) === world.realm.exp);
    for (const b of bar.querySelectorAll('[data-rb="cd"]')) b.classList.toggle('on', Number(b.dataset.n) === world.realm.cd);
    if (!$('realm-power').classList.contains('hidden')) drawRealmPower();
  }
  function drawRealmPower() {
    if (!realmOn || !world || !world.realm) return;
    realmTick();
    $('realm-power-body').innerHTML = realmPowerHtml(world, realmRun ? realmRun.levels : []);
  }
  function toggleRealmPower(open) {
    const el = $('realm-power');
    el.classList.toggle('hidden', !open);
    if (open) drawRealmPower();
  }
  setInterval(() => { if (realmOn && mode === 'play' && !$('realm-power').classList.contains('hidden')) drawRealmPower(); }, 1000);
  function realmBarDo(b) {
    if (!realmOn || !world || !world.realm) return;
    const d = b.dataset;
    if (d.rb === 'exp') { realmTick(); realmRun.mixed = true; applyNow({ type: 'realm', do: 'exp', n: Number(d.n) }); }
    else if (d.rb === 'level') { realmTick(); realmButton = true; try { applyNow({ type: 'realm', do: 'level', n: Number(d.n) || 1 }); } finally { realmButton = false; } }
    else if (d.rb === 'cd') applyNow({ type: 'realm', do: 'cd', n: Number(d.n) });
    else if (d.rb === 'heal') applyNow({ type: 'realm', do: 'heal' });
    else if (d.rb === 'clearLog') applyNow({ type: 'realm', do: 'clearLog' });
    else if (d.rb === 'note' || d.rb === 'noteShut') { realmNoteShut = d.rb === 'noteShut'; drawRealmBar(); } // (2.15.3)
    else if (d.rb === 'gear') {
      const p = world.player;
      let sd = (Date.now() & 0xffff) + 11;
      const rng = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (const slot of SLOTS) p.equipped[slot] = realmGear(rng, world.cls, p.level, slot, 'typical');
      world.recalcStats(); persist();
      hud.feedText('Gear a player of this level usually has: on.');
    } else if (d.rb === 'power') toggleRealmPower($('realm-power').classList.contains('hidden'));
    else if (d.rb === 'leave') { persist(); setMode('title'); }
  }
  $('realm-bar').addEventListener('click', (e) => { const b = e.target.closest('button[data-rb]'); if (b) realmBarDo(b); });
  $('realm-power').addEventListener('click', (e) => { const b = e.target.closest('button[data-rb]'); if (b) realmBarDo(b); });
  $('realm-note').addEventListener('click', (e) => { const b = e.target.closest('button[data-rb]'); if (b) realmBarDo(b); }); // (2.15.3)
  $('realm-power-close').addEventListener('click', () => toggleRealmPower(false));
  $('realm-close').addEventListener('click', () => $('realm').classList.add('hidden'));
  $('btn-title-realm').addEventListener('click', () => openRealm());
  // (2.12.1) Ko Ko: "can you make it easy and just have it on a batch file or so". `?realm` opens the Test Realm's page as
  // the game starts (the batch file "Play Afterwish - Test Realm.bat" opens that address); `?realm=<id>` goes straight in
  // with one of "Try what's new". Never on the live site (no offline play there).
  if (!LIVE_SITE && /[?&]realm\b/.test(BOOT_SEARCH)) {
    const want = new URLSearchParams(BOOT_SEARCH).get('realm');
    let n = 0;
    const go = () => {
      if (mode !== 'title' || loading.open) { if (n++ < 150) setTimeout(go, 200); return; }
      const t = want && TRY_NEW.find((x) => x.id === want);
      if (t) realmMake({ cls: t.cls, spec: t.spec || null, level: t.level, gear: t.gear || 'typical', story: true }, t);
      else openRealm();
    };
    setTimeout(go, 300);
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'F7' && !e.repeat && realmOn && mode === 'play') { e.preventDefault(); toggleRealmPower($('realm-power').classList.contains('hidden')); } });
  $('btn-title-practice').addEventListener('click', () => openPracticeChooser());
  $('btn-practice').addEventListener('click', () => {
    if (world && world.practice) return;
    // (1.74.26) Ko Ko: "give a warning when players try to enter the practice room that it will exit them from the server"
    if (net && !practiceAsked) {
      showNotice({ title: 'Leave the server for the Practice Yard?', text: 'The Practice Yard is played alone, off the server: going in takes you out of this world (your hero is saved first). You can come back from the start menu.', go: 'Leave and go to the yard', onGo: () => { $('notice').classList.add('hidden'); practiceAsked = true; $('btn-practice').click(); } });
      return;
    }
    practiceAsked = false;
    actions.togglePause && mode === 'pause' && actions.togglePause();
    // out of the world (saved, as the menu's leave does) and on to the yard's chooser
    if (mode !== 'title') $('btn-town').click();
    let n = 0;
    const wait = () => { if (mode === 'title') openPracticeChooser(); else if (n++ < 50) setTimeout(wait, 200); };
    wait();
  });
  $('practice-close').addEventListener('click', () => $('practice').classList.add('hidden'));
  $('practice-panel-close').addEventListener('click', () => togglePracticePanel(false));
  $('practice-panel').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !world || !world.practice) return;
    const d = b.dataset;
    if (d.ppcls) switchPracticeClass(d.ppcls);
    else if (d.ppspec) applyNow({ type: 'practice', do: 'spec', id: d.ppspec });
    else if (d.ppjob) applyNow({ type: 'practice', do: 'job', on: d.ppjob === '1' });
    else if (d.ppawaken) applyNow({ type: 'practice', do: 'awaken', on: d.ppawaken === '1' }); // (1.76)
    else if (d.ppform) applyNow({ type: 'practice', do: 'form', on: d.ppform === '1' });
    else if (d.pplimit) applyNow({ type: 'practice', do: 'limit', on: d.pplimit === '1' });
    else if (d.pplimitfill != null) applyNow({ type: 'practice', do: 'limitFill' });
    else if (d.ppranks) applyNow({ type: 'practice', do: 'ranks', n: Number(d.ppranks) });
    else return;
    sfx.ui && sfx.ui();
    setTimeout(() => { renderPracticePanel(); drawPracticeBar(); }, 60);
  });
  $('practice-enter').addEventListener('click', () => enterPractice());
  $('practice-bar').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-pr]'); if (!b || !world || !world.practice) return;
    if (b.dataset.pr === 'leave') return leavePractice();
    if (b.dataset.pr === 'panel') { b.blur(); return togglePracticePanel(true); }
    if (b.dataset.pr === 'dummy') { b.blur(); practiceDummy(); return; }
    applyNow({ type: 'practice', do: b.dataset.pr });
    setTimeout(drawPracticeBar, 60);
  });
  $('practice-bar').addEventListener('change', (e) => {
    if (!world || !world.practice) return;
    const t = e.target;
    if (t.id === 'practice-boss' && t.value) { applyNow({ type: 'practice', do: 'boss', boss: t.value }); t.value = ''; }
    else if (t.id === 'practice-god') applyNow({ type: 'practice', do: 'god', on: t.checked });
    else if (t.id === 'practice-nocd') applyNow({ type: 'practice', do: 'noCd', on: t.checked });
    t.blur(); // (so the skill keys work again at once)
    setTimeout(drawPracticeBar, 60);
  });
  $('glossary-close').addEventListener('click', () => toggleGlossary(false));
  $('glossary-find').addEventListener('input', (e) => filterGlossary($('glossary-body'), e.target.value));
  { const hb = $('help-glossary'); if (hb) hb.addEventListener('click', () => { toggleHelp(false); toggleGlossary(true); }); }
  $('fishbook-close').addEventListener('click', () => toggleFishbook(false));

  // ---- (1.61) The Roost: the account's wyrms (sim/wyrms.js; docs/design/wyrms.md)
  function renderRoost() {
    const p = world.player, S = world.wyrmState(p), sharp = p.spec === 'sharpshooter', tier = world.heroReach ? world.heroReach(p) : 1; // (1.89) how far past The Unmade (it was: the World Tier)
    const pct = (x) => `${Math.round(x * 100)}%`;
    const adOf = (W) => WYRM_AD[W.rarity] * (0.5 + (0.5 * ((S.lv[W.id] || 1) - 1)) / (WYRM.maxLv - 1));
    const on = WYRM_BY_ID[S.on], look = WYRM_BY_ID[S.look];
    $('roost-now').innerHTML = `<div class="roost-eq"><span class="roost-dot" style="--c:${WYRM_COLOR[on.rarity]}"></span><div><b style="color:${WYRM_COLOR[on.rarity]}">${esc(on.name)}</b> <small>${WYRM_RARITY[on.rarity]} · level ${S.lv[on.id] || 1} of ${WYRM.maxLv}</small><p>${esc(on.text)} +${pct(adOf(on))} attack damage.</p>${look.id !== on.id ? `<p class="roost-look">Wearing the look of <b>${esc(look.name)}</b>.</p>` : ''}${sharp ? '' : '<p class="roost-look">Only a Sharpshooter flies them: this hero is not one.</p>'}</div></div>`;
    // (1.65) the hunt: what she tracks, how much sign she has of it, and her Ember Plums
    { const H = sharp && world.wyrmHunt ? world.wyrmHunt(p) : null, food = S.food || 0;
      const names = H ? H.home.map((m) => (MAPS[m] ? MAPS[m].name : m)).join(' or ') : '';
      $('roost-now').innerHTML += `<div class="roost-hunt"><div class="roost-plums"><b>${food.toLocaleString()}</b> Ember Plum${food === 1 ? '' : 's'}<small>what a wyrm eats: from sign-bearers and from every wild wyrm you wear down</small></div>${H ? `<div class="roost-track" style="--c:${WYRM_COLOR[H.W.rarity]}"><b>Tracking ${esc(H.W.name)}</b><span>Sign ${Math.floor(H.sign * 100)}%${H.sign >= 1 ? ': it comes with your next kill' : ''}</span><i><u style="width:${Math.floor(H.sign * 100)}%"></u></i><label class="roost-trail"><input type="checkbox" id="wyrm-trail" ${settings.wyrmTrail === false ? '' : 'checked'}> Lead me to it (the guiding line follows the hunt when no quest needs it)</label><small>${H.rate > 1 ? `You are on one of its own maps: ${WYRM.home}× the sign and ${WYRM.home}× the chance.` : `Base rate here. ${WYRM.home}× in ${esc(names)}: the trail leads there while you track it.`}</small></div>` : sharp ? '<div class="roost-track"><b>Every wyrm of this World Tier is caught</b><span>They still come back now and then, for a fight, a chest and plums.</span></div>' : ''}</div>`; }
    const tracked = sharp && world.wyrmTracked ? world.wyrmTracked(p) : null;
    $('roost-grid').innerHTML = WYRMS.map((W) => {
      const have = S.caught.includes(W.id), lv = S.lv[W.id] || 1, c = WYRM_COLOR[W.rarity];
      const where = W.own ? 'Hers from the start' : W.all ? `Comes when all five Immortal wyrms are caught (${IMMORTAL_WYRMS.filter((id) => S.caught.includes(id)).length} of 5)` : `any map, 1 in ${WYRM_ODDS[W.rarity].toLocaleString()} kills. ${WYRM.home}× in ${W.maps.map((m) => MAPS[m] ? MAPS[m].name : m).join(', ').replace(/, ([^,]*)$/, ' and $1')}: 1 in ${(WYRM_ODDS[W.rarity] / WYRM.home).toLocaleString()}${W.tier ? ` · ${REACH_HOW[W.tier] || ''}` : ''}`;
      const need = wyrmPlums(lv), canFeed = have && lv < WYRM.maxLv && (S.food || 0) >= need;
      const canTrack = sharp && !have && W.maps && (W.tier || 1) <= tier, isTracked = !!tracked && tracked.id === W.id;
      return `<article class="roost-card${have ? '' : ' unmet'}${S.on === W.id ? ' on' : ''}" style="--c:${c}">
        <div class="roost-ico${have ? '' : ' unknown'}"><img src="icons/wyrm_${have ? W.id : 'unknown'}.webp" alt="" draggable="false" loading="lazy">${have ? '' : '<span>?</span>'}</div>
        <header><span class="roost-dot" style="--c:${c}"></span><b>${have || W.rarity < 4 ? esc(W.name) : '???'}</b><small>${WYRM_RARITY[W.rarity]}${have ? ` · level ${lv}` : ''}</small></header>
        <p>${esc(W.text)}</p><p class="roost-ad">${have ? `+${pct(adOf(W))} attack damage now` : `up to +${pct(WYRM_AD[W.rarity])} attack damage`}${have && lv < WYRM.maxLv ? ` (${pct(WYRM_AD[W.rarity])} at level ${WYRM.maxLv})` : ''}</p>
        <p class="roost-where">${have ? '' : '<b>Where:</b> '}${have ? '' : esc(where)}${!have && W.tier && tier < W.tier ? ' <i>(not yet)</i>' : ''}</p>
        ${have ? `<div class="roost-acts"><button type="button" class="tiny ${S.on === W.id ? 'ghost' : 'primary'}" data-wyrm="equip" data-id="${W.id}" ${S.on === W.id ? 'disabled' : ''}>${S.on === W.id ? 'Flying' : 'Fly this one'}</button><button type="button" class="tiny ghost" data-wyrm="look" data-id="${W.id}" ${S.look === W.id ? 'disabled' : ''}>${S.look === W.id ? 'Look worn' : 'Wear its look'}</button><button type="button" class="tiny ghost" data-wyrm="feed" data-id="${W.id}" ${canFeed ? '' : 'disabled'} title="${lv >= WYRM.maxLv ? 'Fully grown' : `It eats ${need} Ember Plum${need === 1 ? '' : 's'} to reach level ${lv + 1} (you have ${(S.food || 0).toLocaleString()}). Sign-bearers drop them, and every wild wyrm you wear down leaves some.`}">${lv >= WYRM.maxLv ? 'Fully grown' : `Feed · ${need} Ember Plum${need === 1 ? '' : 's'}`}</button></div>` : canTrack ? `<div class="roost-acts"><button type="button" class="tiny ${isTracked ? 'ghost' : 'primary'}" data-wyrm="track" data-id="${W.id}" ${isTracked ? 'disabled' : ''}>${isTracked ? 'Tracking' : 'Track this one'}</button></div>` : ''}
      </article>`;
    }).join('');
  }
  function toggleRoost(open) { const el = $('roost'); if (!el) return; el.classList.toggle('hidden', !open); if (open) { renderRoost(); $('roost-close').focus(); } }
  $('btn-roost').addEventListener('click', () => openCollection()); // (1.74) the subclass's own (the Roost for a Sharpshooter)
  // ---- (1.74) Every other subclass's collection (sim/troves.js, ui/troves.js; docs/design/collections.md)
  function renderTrove() {
    const P = world ? trovePage(world) : null;
    if (!P) return;
    $('trove-title').textContent = P.title; $('trove-sub').textContent = P.sub;
    $('trove-now').innerHTML = P.now; $('trove-grid').innerHTML = P.grid;
    $('trove').style.setProperty('--trove', P.color);
  }
  function toggleTrove(open) { const el = $('trove'); if (!el) return; el.classList.toggle('hidden', !open); if (open) { renderTrove(); $('trove-close').focus(); } }
  /** The collection button, the menu row and U: the Roost for a Sharpshooter, else this subclass's own. */
  function openCollection() {
    const p = world && world.player;
    if (!p) return;
    if (p.spec === 'sharpshooter') return toggleRoost(true);
    if (!p.spec || !TROVES[p.spec]) return void hud.hint(`Every subclass has a collection of its own: choose your subclass at level ${CONFIG.SPEC_LEVEL} (you are ${p.level}).`, 6);
    toggleTrove(true);
  }
  $('btn-trove').addEventListener('click', () => { openCollection(); $('btn-trove').blur(); });
  $('trove-close').addEventListener('click', () => toggleTrove(false));
  $('trove').addEventListener('click', (e) => {
    const b = e.target.closest('[data-trove]');
    if (!b || b.disabled || !world || !world.player) return;
    applyNow({ type: 'trove', do: b.dataset.trove, id: b.dataset.id, spec: world.player.spec });
    setTimeout(() => { renderTrove(); hud.trackHtml = null; }, 60);
  });
  document.addEventListener('trove-open', () => openCollection()); // the tracker's row
  document.addEventListener('trove-pin', (e) => { // the tracker's star: pin (track) or unpin
    const p = world && world.player; if (!p) return;
    if (p.spec === 'sharpshooter') { const H = world.wyrmHunt ? world.wyrmHunt(p) : null; if (e.detail && e.detail.on && H) applyNow({ type: 'wyrm', do: 'track', id: H.W.id }); else applyNow({ type: 'wyrm', do: 'untrack' }); }
    else { const H = world.troveHunt ? world.troveHunt(p) : null; applyNow(e.detail && e.detail.on && H ? { type: 'trove', do: 'track', id: H.I.id, spec: p.spec } : { type: 'trove', do: 'untrack', spec: p.spec }); }
    hud.trackHtml = null;
  });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyU' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || mode !== 'play') return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault(); openCollection();
  });
  /** Each frame (a few times a second): the big button, and what to do now while a meeting is on. */
  let troveAt = 0, troveBtnKey = '', trovePromptKey = '';
  function troveFrame(now) {
    if (now < troveAt) return;
    troveAt = now + 200;
    const btn = $('btn-trove'), B = world && mode !== 'title' ? troveButton(world) : null;
    const key = B ? `${B.spec}|${B.name}|${B.line}|${B.sub}|${B.hot}` : '';
    if (key !== troveBtnKey) {
      troveBtnKey = key;
      btn.classList.toggle('hidden', !B);
      if (B) { btn.querySelector('img').src = B.img; btn.querySelector('b').textContent = B.name; btn.querySelector('small').textContent = B.line; btn.querySelector('i').textContent = B.sub; btn.classList.toggle('hot', !!B.hot); btn.style.setProperty('--trove', TROVES[B.spec] ? TROVES[B.spec].color : '#ffd98a'); }
    }
    let el = $('trove-prompt');
    const P = world && mode === 'play' ? trovePrompt(world, (s) => (s === 'Space' ? 'Space' : slotKey(s) || s)) : null;
    const pk = P ? P.html + P.color + !!P.urgent + (P.steps ? P.at + '|' + P.done.join('') + '|' + (P.secs == null ? '' : Math.ceil(P.secs)) : '') : '';
    if (pk === trovePromptKey) return;
    trovePromptKey = pk;
    if (!el) { el = document.createElement('div'); el.id = 'trove-prompt'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.classList.toggle('on', !!P); el.classList.toggle('urgent', !!(P && P.urgent)); el.classList.toggle('steps', !!(P && P.steps));
    if (P && P.steps) {
      // (1.102) the meeting's steps in order: the one to do now marked, those done ticked, the clock by the name
      const s = P.secs == null ? null : Math.ceil(P.secs), clock = s == null ? '' : `<span class="tp-clock${s < 10 ? ' warn' : ''}">${s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`} left</span>`;
      el.innerHTML = `<div class="tp-head"><b>${P.title}</b>${clock}</div><ol class="tp-steps">${P.steps.map((h, i) => `<li class="${i === P.at ? 'now' : P.done[i] ? 'done' : 'later'}"><i>${P.done[i] ? '✓' : i + 1}</i><span>${h}</span></li>`).join('')}</ol>`;
      el.style.setProperty('--c', P.color);
    } else if (P) { el.innerHTML = `<span>${P.html}</span>`; el.style.setProperty('--c', P.color); }
  }
  document.addEventListener('roost-open', () => toggleRoost(true)); // (1.65) the tracker's hunt row
  document.addEventListener('goals-open', () => { if (mode === 'play') setMode('journal'); if (mode === 'journal') $('jt-goals').click(); }); // (1.74.25) the tracker's next goal
  $('roost').addEventListener('change', (e) => { if (e.target && e.target.id === 'wyrm-trail') { settings.wyrmTrail = e.target.checked; storeSettings(settings); trailFrame(performance.now(), true); } }); // (1.69) the hunt's trail, on or off
  $('roost-close').addEventListener('click', () => toggleRoost(false));
  $('roost-grid').addEventListener('click', (e) => { const b = e.target.closest('[data-wyrm]'); if (!b || b.disabled) return; applyNow({ type: 'wyrm', do: b.dataset.wyrm, id: b.dataset.id }); setTimeout(renderRoost, 60); });
  $('shop-close').addEventListener('click', () => toggleShop(false));
  $('shop-pull1').addEventListener('click', () => shopWish(1));
  $('shop-pull10').addEventListener('click', () => shopWish(10));
  $('btn-respec').addEventListener('click', (e) => armThenRun(e.currentTarget, 'Click again to reset your talents', () => applyNow({ type: 'respec' })));
  $('btn-town').addEventListener('click', () => {
    if (world && world.practice) { leavePractice(); return; } // (1.74.23)
    if (trialRun) {
      finishTrial();
      return;
    }
    if (net) {
      if (net.server && world.mode === 'arena') {
        // (0.59) leave an Echo Ring run: home to Haven with the spoils
        applyNow({ type: 'ringLeave' });
        setMode('play');
        return;
      }
      if (net.server) {
        // (0.56.4) wait for the server's last save first
        const was = net;
        $('btn-town').disabled = true;
        finalSave(was).then(() => {
          $('btn-town').disabled = false;
          if (net === was) leaveRoom('You left the server world. Your progress is saved.');
        });
        return;
      }
      leaveRoom(net.role === 'host' ? 'You closed the room.' : 'You left the room.');
      return;
    }
    if (world.mode === 'explore') {
      if (!opening.active) persist(); // (1.103.1) a hero left mid-opening is not kept: the opening starts over
      setMode('title');
    } else {
      if (world.ring && !world.gameOver) applyNow({ type: 'ringLeave' }); // (0.59) the spoils come home
      enterTown();
    }
  });
  $('btn-wipe').addEventListener('click', (e) => armThenRun(e.currentTarget, 'Click again to delete everything', wipe));
  $('btn-retry').addEventListener('click', () => startRun(save));
  $('btn-defeat-town').addEventListener('click', () => enterTown());
  $('btn-defeat-gear').addEventListener('click', () => actions.toggleInventory());
  $('btn-gear').addEventListener('click', () => actions.toggleInventory());
  $('btn-menu').addEventListener('click', () => actions.togglePause());
  $('inv-close').addEventListener('click', () => actions.toggleInventory());
  $('town-gear').addEventListener('click', () => actions.toggleInventory());
  $('btn-weekly').addEventListener('click', () => openTrial());
  $('town-title').addEventListener('click', () => {
    persist();
    setMode('title');
  });
  $('btn-reroll').addEventListener('click', () => { if (!popTooSoon($('augment-cards'))) applyNow({ type: 'reroll' }); }); // (1.73)

  // Settings controls
  // (1.102) mute is a button here (M is the map)
  function showMute() { const b = $('mute-all'); if (!b) return; b.textContent = settings.muted ? 'Sound is off: turn it on' : 'Sound is on: mute it'; b.setAttribute('aria-pressed', settings.muted ? 'true' : 'false'); b.classList.toggle('on', !!settings.muted); }
  $('mute-all').addEventListener('click', () => actions.toggleMute());
  showMute();
  $('volume').value = Math.round(settings.volume * 100);
  $('volume').addEventListener('input', (e) => {
    settings.volume = e.target.value / 100;
    sfx.setVolume(settings.volume);
    storeSettings(settings);
  });
  $('volume').addEventListener('change', () => sfx.parry(false));
  $('voice-volume').value = Math.round((settings.voiceVolume ?? 0.8) * 100); // (0.99)
  $('voice-volume').addEventListener('input', (e) => {
    settings.voiceVolume = e.target.value / 100;
    voice.volume = settings.voiceVolume;
    storeSettings(settings);
  });
  $('voice-volume').addEventListener('change', () => voice.say(['wren', 'bram', 'pip', 'bastian'][Math.floor(Math.random() * 4)], 'greet', 2));
  $('music-volume').value = Math.round((settings.musicVolume ?? 0.25) * 100);
  $('music-volume').addEventListener('input', (e) => {
    settings.musicVolume = e.target.value / 100;
    music.setVolume(settings.musicVolume);
    storeSettings(settings);
  });
  // Attack-move target and auto-attack
  const amRoot = $('am-near');
  const refreshAm = () => {
    for (const b of amRoot.children) b.setAttribute('aria-pressed', b.dataset.key === actions.attackMoveNear() ? 'true' : 'false');
  };
  for (const b of amRoot.children) {
    b.addEventListener('click', () => {
      settings.attackMoveNear = b.dataset.key;
      storeSettings(settings);
      refreshAm();
    });
  }
  refreshAm();
  // (1.33) the skills' keys: click a skill, press the key it should be on (two skills on one key trade places)
  {
    const root = $('skill-keys'), msg = $('skill-keys-msg');
    const NAMES = { q: 'Quick 1', z: 'Quick 2', e: 'Quick 3', x: 'Quick 4', w: 'Strong 1', c: 'Strong 2', d: 'Strong 3', f: 'Strong 4', r: 'Ultimate', b1: 'Subclass 1', b2: 'Subclass 2', b3: 'Subclass 3', en1: 'Enlightened 1', en2: 'Enlightened 2', fifth: '5th Job', lib: 'Eternal weapon' };
    let arming = null;
    const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
    const idle = 'Click a skill, then press the key you want it on. A key another skill is on trades places with it. Over the shoulder the keys are their own.';
    const draw = () => {
      const keys = skillKeys(settings.skillKeys);
      const kit = (world && world.kit) || {};
      root.innerHTML = SKILL_SLOTS.map((sl) => `<button type="button" data-slot="${sl}" class="${arming === sl ? 'arming' : ''}"><kbd>${arming === sl ? '…' : esc(keyName(keys[sl]) || '–')}</kbd><span>${esc(kit[sl] && kit[sl].name && ((sl !== 'fifth' && sl !== 'lib') || world.abilityUnlocked(sl)) ? kit[sl].name : NAMES[sl])}</span></button>`).join('') + '<button type="button" data-reset="1" class="ghost">Back to the usual keys</button>';
      for (const lab of document.querySelectorAll('#indicators label')) { const sel = lab.querySelector('select'), k = lab.querySelector('kbd'); if (sel && k) k.textContent = keyName(keys[sel.dataset.slot]); }
    };
    const stopArming = () => { arming = null; removeEventListener('keydown', onKey, true); draw(); };
    const onKey = (e) => {
      if (!arming) return;
      e.preventDefault(); e.stopPropagation();
      const key = (e.key || '').toLowerCase();
      if (['shift', 'control', 'alt', 'meta'].includes(key)) return;
      if (key === 'escape') { say(idle); return stopArming(); }
      const r = rebind(skillKeys(settings.skillKeys), arming, key);
      if (!r.ok) return say(r.why, true);
      settings.skillKeys = r.keys;
      storeSettings(settings);
      applySkillKeys();
      say(r.swapped ? `Done. The skill that was on ${keyName(key)} took the other key.` : `Done: on ${keyName(key)} now.`);
      stopArming();
    };
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.reset) { delete settings.skillKeys; storeSettings(settings); applySkillKeys(); say('Back to the usual keys.'); return stopArming(); }
      if (arming) removeEventListener('keydown', onKey, true);
      arming = b.dataset.slot;
      addEventListener('keydown', onKey, true);
      say('Press a key (Esc to leave it as it is).');
      draw();
    });
    say(idle);
    drawSkillKeys = draw;
    draw();
  }
  // (0.62) the Ring's next-wave key, and starting the next wave by itself
  const nwk = $('next-wave-key');
  nwk.value = nextWaveKey() || 'enter';
  // (1.54) and if a skill is on that key, say which, here where it is chosen
  const nwClash = () => {
    const el = $('next-wave-clash'), k = nextWaveKey(); if (!el) return;
    const slot = k ? Object.keys(currentKeys() || {}).find((sl) => currentKeys()[sl] === k) : null;
    const def = slot && world && world.kit ? world.kit[slot] : null;
    el.hidden = !slot;
    if (slot) el.textContent = `${k.toUpperCase()} is also ${def && def.name ? `your ${def.name} key` : 'a skill key'}: between waves it starts the next wave, in a fight it casts the skill.`;
  };
  nwk.addEventListener('change', (e) => {
    settings.nextWaveKey = e.target.value;
    storeSettings(settings);
    hud.nextWaveLabel = nextWaveLabel();
    hud.nextWaveKeyName = (nextWaveKey() || 'Enter').toUpperCase();
    nwClash();
  });
  nwk.addEventListener('focus', nwClash);
  setInterval(() => { if (mode === 'pause' || mode === 'settings') nwClash(); }, 1500);
  // (0.66) augment priority
  const openAugPri = () => { renderAugPriority(); $('augpri').classList.remove('hidden'); };
  $('btn-augpri').addEventListener('click', openAugPri);
  $('btn-augpri-set').addEventListener('click', openAugPri);
  $('btn-augpri-close').addEventListener('click', () => $('augpri').classList.add('hidden'));
  $('augpri-auto').addEventListener('change', (e) => {
    settings.autoAug = e.target.checked;
    storeSettings(settings);
    if (settings.autoAug && mode === 'augment') { autoSent = ''; if (autoAugment()) { $('augpri').classList.add('hidden'); } }
  });
  $('btn-augpri-reset').addEventListener('click', () => {
    settings.augOrder = Object.assign({}, settings.augOrder, { [world.cls]: undefined });
    storeSettings(settings);
    renderAugPriority();
  });
  $('augpri-list').addEventListener('click', (e) => {
    const up = e.target.closest('[data-up]'), down = e.target.closest('[data-down]');
    const order = augOrder();
    if (up) moveAug(up.dataset.up, order.indexOf(up.dataset.up) - 1);
    if (down) moveAug(down.dataset.down, order.indexOf(down.dataset.down) + 1);
  });
  let augDrag = null;
  $('augpri-list').addEventListener('dragstart', (e) => { const r = e.target.closest('.augpri-row'); augDrag = r && r.dataset.id; if (r) r.classList.add('dragging'); });
  $('augpri-list').addEventListener('dragover', (e) => e.preventDefault());
  $('augpri-list').addEventListener('drop', (e) => {
    e.preventDefault();
    const r = e.target.closest('.augpri-row');
    if (augDrag && r && r.dataset.id !== augDrag) moveAug(augDrag, augOrder().indexOf(r.dataset.id));
    augDrag = null;
  });
  $('augpri-list').addEventListener('dragend', () => { augDrag = null; });
  $('auto-wave').checked = !!settings.autoWave;
  $('auto-wave').addEventListener('change', (e) => {
    settings.autoWave = e.target.checked;
    storeSettings(settings);
  });
  hud.nextWaveLabel = nextWaveLabel();
  hud.nextWaveKeyName = (nextWaveKey() || 'Enter').toUpperCase();
  // (0.89) how fast the view turns over the shoulder
  input.sens = Number(settings.lookSens) || 1;
  $('look-sens').value = String(input.sens);
  $('look-sens-val').textContent = `${input.sens.toFixed(1)}×`;
  $('look-sens').addEventListener('input', (e) => {
    input.sens = Number(e.target.value) || 1;
    settings.lookSens = input.sens;
    $('look-sens-val').textContent = `${input.sens.toFixed(1)}×`;
    storeSettings(settings);
  });
  // (1.8) skill indicators, slot by slot: Auto (only skills you aim), Always, Never
  for (const sel of document.querySelectorAll('#indicators select')) {
    const slot = sel.dataset.slot;
    sel.innerHTML = '<option value="auto">Auto</option><option value="on">Always</option><option value="off">Never</option>';
    sel.value = (settings.indicators && settings.indicators[slot]) || (settings.skillPreview === false ? 'off' : 'auto');
    sel.addEventListener('change', () => {
      settings.indicators = Object.assign({}, settings.indicators, { [slot]: sel.value });
      storeSettings(settings);
    });
  }
  // (1.8) hills (drawn only)
  // (1.8.5) Gentle (the default), Full or Off; Very low graphics: flat unless asked (true/false from 1.8.4: Gentle/Off)
  const hillsWanted = () => (settings.hills == null ? (settings.graphics === 'lowest' ? 'off' : 'gentle') : settings.hills === true ? 'gentle' : settings.hills === false ? 'off' : settings.hills);
  $('boss-cine').value = settings.bossCine === 'calm' || (settings.bossCine == null && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'calm' : 'full'; // (1.83)
  $('boss-cine').addEventListener('change', (e) => { settings.bossCine = e.target.value === 'calm' ? 'calm' : 'full'; storeSettings(settings); });
  $('hills').value = hillsWanted();
  renderer.setHills(hillsWanted());
  $('hills').addEventListener('change', (e) => {
    settings.hills = e.target.value;
    storeSettings(settings);
    renderer.setHills(settings.hills);
  });
  { // (1.14) the combo counter, on or off
    const sc = $('show-combo');
    sc.checked = settings.showCombo !== false;
    { // (1.45) the cursor: shape, size, colour
      const cur = () => ({ ...CURSOR_DEFAULT, ...(settings.cursor || {}) });
      const lists = [['cursor-style', 'style', Object.entries(CURSOR_STYLES).map(([k, v]) => [k, v])], ['cursor-size', 'size', Object.entries(CURSOR_SIZES).map(([k, v]) => [k, v[0]])], ['cursor-color', 'color', () => [...Object.entries(CURSOR_COLORS).map(([k, v]) => [k, v[0]]), ...PRIZES.filter((z) => z.kind === 'cursor' && world && world.player && world.player.shop && (world.player.shop.owned || []).includes(z.id)).map((z) => [z.hex, `${z.name.replace(/ cursor$/, '')} (Wishing Shop)`])]]];
      const show = () => { const o = applyCursor(cur()), pv = $('cursor-preview'); if (pv) pv.innerHTML = [['point', '#3f6a34', 'The pointer'], ['aim', '#6b6660', 'Aiming a skill'], ['foe', '#3f6a34', 'Over an enemy'], ['talk', '#6b6660', 'Someone to talk to'], ['look', '#c8541a', 'Something to look at']].map(([kind, bg, what]) => `<i style="background:${bg}" title="${what}">${o.style === 'system' ? '+' : cursorSvg({ ...o, size: 'large' }, kind).svg}</i>`).join(''); };
      for (const [id, key, opts] of lists) {
        const el = $(id); if (!el) continue;
        const fill = () => { el.innerHTML = (typeof opts === 'function' ? opts() : opts).map(([k, name]) => `<option value="${k}">${name}</option>`).join(''); el.value = cur()[key]; if (el.value !== cur()[key]) el.value = CURSOR_DEFAULT[key]; };
        fill();
        if (typeof opts === 'function') { document.addEventListener('shop-owned', fill); $('btn-settings').addEventListener('click', fill); } // (1.46) a cursor colour won in the shop joins the list
        el.addEventListener('change', () => { settings.cursor = { ...cur(), [key]: el.value }; storeSettings(settings); show(); });
      }
      show();
    }
    { // (1.52) the view a little south of the hero
      const vs = $('view-south');
      const set = () => { renderer.southLead = Number.isFinite(+settings.viewSouth) ? +settings.viewSouth : 2.5; };
      if (vs) { vs.value = String(Number.isFinite(+settings.viewSouth) ? +settings.viewSouth : 2.5); vs.addEventListener('input', () => { settings.viewSouth = +vs.value; storeSettings(settings); set(); }); }
      set();
      // Ctrl with the mouse in the bottom fifth of the screen: look further south while it is held
      const peek = (e) => { renderer.southPeek = e.ctrlKey && e.clientY > window.innerHeight * 0.8 ? 6 : 0; };
      window.addEventListener('mousemove', peek); window.addEventListener('keydown', (e) => { if (e.key === 'Control' && lastMouseY > window.innerHeight * 0.8) renderer.southPeek = 6; }); window.addEventListener('keyup', (e) => { if (e.key === 'Control') renderer.southPeek = 0; });
      let lastMouseY = 0; window.addEventListener('mousemove', (e) => { lastMouseY = e.clientY; });
      // a new help is told once, where it will be seen (Ko Ko: "make sure players are aware of it, always by default")
      if (!settings.viewSouthTold) { const tell = setInterval(() => { if (mode === 'play' && world && !settings.viewSouthTold) { settings.viewSouthTold = true; storeSettings(settings); hud.hint('New: the view now sits a little south of your hero, so the skill bar no longer hides the way down. Hold Ctrl with the mouse at the bottom of the screen to look further. Change it in Settings, View south.', 14); clearInterval(tell); } }, 2500); }
    }
    { // (1.65) which finds get the gold banner
      const box = $('rare-kinds');
      const KINDS = [['chest', 'Radiant chests with only fragments inside'], ['immortal', 'Immortal gear'], ['wish', 'Wishstruck gear'], ['essence', 'Eternity Essence and Eternal forging'], ['wyrm', 'Wild wyrms: coming, and caught'], ['wyrmAgain', 'Wyrms you already fly, calmed'], ['fish', 'A new fish in the journal, and the two rarest'], ['earned', 'Stickers, weapon glows and keepsakes'], ['storied', 'A Storied enemy appearing']];
      settings.rareOff = settings.rareOff && typeof settings.rareOff === 'object' ? settings.rareOff : {};
      hud.rareOff = settings.rareOff;
      if (box) {
        box.innerHTML = KINDS.map(([k, name]) => `<label><input type="checkbox" data-rare="${k}" ${settings.rareOff[k] ? '' : 'checked'}> ${name}</label>`).join('');
        box.addEventListener('change', (e) => { const k = e.target && e.target.dataset && e.target.dataset.rare; if (!k) return; if (e.target.checked) delete settings.rareOff[k]; else settings.rareOff[k] = true; storeSettings(settings); });
      }
    }
    { // (2.4) tutorials: skip the ones seen; forget which
      const ts = $('tut-skip-seen');
      ts.checked = settings.tutSkipSeen !== false;
      ts.addEventListener('change', () => { settings.tutSkipSeen = ts.checked; storeSettings(settings); });
      $('btn-tut-reset').addEventListener('click', () => { settings.tutSeen = []; storeSettings(settings); hud.feedText('Every tutorial will be shown again.'); });
    }
    const ap = $('auto-pot'); // (2.14.14) Drink for me
    if (ap) { ap.checked = !!settings.autoPot; ap.addEventListener('change', () => { settings.autoPot = ap.checked; storeSettings(settings); }); }
    const qtr = $('quest-trail'); // (1.26)
    if (qtr) {
      qtr.checked = settings.questTrail !== false;
      qtr.addEventListener('change', () => { settings.questTrail = qtr.checked; storeSettings(settings); trailFrame(performance.now(), true); });
    }
    sc.addEventListener('change', () => { settings.showCombo = sc.checked; storeSettings(settings); if (!sc.checked) $('combo').classList.add('hidden'); });
  }
  $('auto-aim').checked = settings.autoAim !== false; // (1.73) skill-shots aim themselves unless turned off
  $('auto-aim').addEventListener('change', (e) => {
    settings.autoAim = e.target.checked;
    storeSettings(settings);
    renderAimSkills();
  });
  $('auto-aim-skills').addEventListener('change', (e) => { // (1.74.29) one skill's own switch
    const n = e.target && e.target.dataset && e.target.dataset.aimskill;
    if (!n) return;
    settings.handAim = Object.assign({}, settings.handAim);
    settings.handAim[n] = !e.target.checked; // (2.15.0) kept either way: a skill aimed by hand by default can be ticked on
    storeSettings(settings);
  });
  $('held-aim').checked = settings.heldAim !== false; // (0.61.2)
  $('held-aim').addEventListener('change', (e) => {
    settings.heldAim = e.target.checked;
    storeSettings(settings);
  });
  $('auto-attack').checked = settings.autoAttack !== false;
  $('auto-attack').addEventListener('change', (e) => {
    settings.autoAttack = e.target.checked;
    storeSettings(settings);
    if (!net || net.role === 'host') world.player.autoAttack = settings.autoAttack; // a joiner's goes to the host below
    world.command({ type: 'setAutoAttack', on: settings.autoAttack });
  });
  // (1.12.8) Simple or Detailed explanations: the detail is marked .x-detail (and a simple wording .x-simple), and hidden
  // unless Detailed is on or Shift is held. A .detail-hint anywhere flips it with a click.
  // (1.74.29) Ko Ko: "I like that 150% zoom for the page makes the skill UI and npc text bigger. Could add the fontsize and
  // Ui size flexiblity to our settings" / "it should also be well known to players so they don't have to strain their
  // eyes". Interface size zooms the HUD; Text size what is read. Both at the top of Display, on the title's first hint,
  // and in Help.
  const SIZES = [0.85, 0.9, 1, 1.15, 1.3, 1.5];
  const applySizes = () => {
    const ui = SIZES.includes(+settings.uiSize) ? +settings.uiSize : 1, tx = SIZES.includes(+settings.textSize) ? +settings.textSize : 1;
    // larger only as far as the window has room for it (on a narrow window the bar would squeeze the health bar away)
    const room = Math.max(1, Math.min(window.innerWidth / 1300, window.innerHeight / 720));
    // (2.20.0) and smaller by itself on a window narrower than the bar: at 1280 wide the buttons on the right ran off
    // the edge ("Cash S", "Guide" cut in half) and the level badge off the left. The bar is 1366 wide at size 1
    const fit = Math.max(0.7, Math.min(1, window.innerWidth / 1380));
    document.documentElement.style.setProperty('--ui-k', String(ui > 1 ? Math.min(ui, room) : +(ui * fit).toFixed(3)));
    document.documentElement.style.setProperty('--text-k', String(tx));
    $('ui-size').value = String(ui); $('text-size').value = String(tx);
    if (hud && hud.sizeLimitBar) hud.sizeLimitBar();
  };
  applySizes();
  window.addEventListener('resize', applySizes); // (2.20.0) the bar follows the window
  window.addEventListener('resize', applySizes);
  for (const [id, key] of [['ui-size', 'uiSize'], ['text-size', 'textSize']]) $(id).addEventListener('change', (e) => { settings[key] = +e.target.value; storeSettings(settings); applySizes(); });
  const applyDetail = () => {
    document.body.classList.toggle('detail', settings.detail === 'full');
    $('detail-level').value = settings.detail === 'full' ? 'full' : 'simple';
  };
  applyDetail();
  $('detail-level').addEventListener('change', (e) => {
    settings.detail = e.target.value;
    storeSettings(settings);
    applyDetail();
  });
  document.addEventListener('click', (e) => {
    const h = e.target.closest('.detail-hint');
    if (!h) return;
    e.preventDefault();
    settings.detail = settings.detail === 'full' ? 'simple' : 'full';
    storeSettings(settings);
    applyDetail();
  });
  // (1.12.10) Buttons answer: the faintest tick as the pointer finds one, and a click when pressed (unless it plays a
  // sound of its own: a class, a purchase, a level-up). Cheap: one listener each, the sounds are synthesised.
  const UI_HOVER = 'button:not(:disabled), .travel-row, .cs-card, .inv-tab, .detail-hint, .tier-row button';
  let lastUiClick = -1e9;
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest(UI_HOVER);
    if (!t || t.contains(e.relatedTarget)) return;
    if (mode === 'play') return; // (not over the game itself)
    if (performance.now() - lastUiClick < 400) return; // (1.13.8) a window redrawn under the pointer by a click isn't a new hover (it ticked again)
    sfx.uiHover();
  }, { passive: true });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('button:not(:disabled), .travel-row');
    if (!t || t.dataset.sfx === 'none') return;
    const at = performance.now();
    lastUiClick = at;
    setTimeout(() => { if (!((sfx.lastPlay || 0) >= at)) sfx.ui(); }, 0);
  }, true);
  // (1.12.10) name tags over other players: Settings, or the Names chip in the server bar (it cycles)
  const applyTags = () => {
    hud.nameTags = ['all', 'names', 'off'].includes(settings.nameTags) ? settings.nameTags : 'all';
    $('name-tags').value = hud.nameTags;
    hud.roomStamp = '';
  };
  applyTags();
  $('name-tags').addEventListener('change', (e) => {
    settings.nameTags = e.target.value;
    storeSettings(settings);
    applyTags();
  });
  $('room-badge').addEventListener('click', (e) => {
    if (!e.target.closest('.rb-names')) return;
    settings.nameTags = { all: 'names', names: 'off', off: 'all' }[hud.nameTags] || 'all';
    storeSettings(settings);
    applyTags();
    hud.setRoom(hud.roomInfo);
  });
  const peek = (on) => document.body.classList.toggle('detail-peek', on);
  window.addEventListener('keydown', (e) => { if (e.key === 'Shift') peek(true); });
  window.addEventListener('keyup', (e) => { if (e.key === 'Shift') peek(false); });
  window.addEventListener('blur', () => peek(false));
  $('dmg-numbers').value = settings.dmgNumbers || 'fewer'; // (0.72.1)
  $('dmg-numbers').addEventListener('change', (e) => {
    settings.dmgNumbers = e.target.value;
    storeSettings(settings);
  });
  $('graphics').value = settings.graphics;
  $('graphics').addEventListener('change', (e) => {
    settings.graphics = e.target.value;
    gfx.level = settings.graphics === 'auto' ? (softGPU ? 'lowest' : 'high') : settings.graphics;
    gfx.t = gfx.frames = gfx.drops = 0;
    gfx.warm = 3;
    renderer.setQuality(gfx.level); document.body.dataset.gfx = gfx.level; // (1.11.8) the page follows the graphics level (CSS)
    storeSettings(settings);
  });

  window.addEventListener('resize', () => renderer.resize());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play') setMode('pause');
    music.setPaused(document.hidden);
  });
  window.addEventListener('pagehide', () => {
    if (mode !== 'title') persist();
  });
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches) {
    $('touch-note').classList.remove('hidden');
  }

  // ---------------------------------------------------------------- events
  /**
   * (0.61.1) Gear changes where you can see them (above the gear panel), with the Combat Power they
   * gained or lost. `cpSeen` is the Combat Power last shown or measured.
   */
  let cpSeen = null, cpCheckAt = 0;
  const gearToastLines = [];
  function measureCp() {
    try {
      return steadyRatings(world).cp;
    } catch (err) {
      return null;
    }
  }
  let autoScrapSum = null; // (0.75.3) auto-scrapped gear, added up for one line
  function gearToast(html, color = null) {
    if (!world || world.trial) return;
    const cp = measureCp();
    const d = cp != null && cpSeen != null ? cp - cpSeen : 0;
    if (cp != null) cpSeen = cp;
    const box = $('gear-toast');
    const el = document.createElement('div');
    el.className = 'gt-line';
    el.innerHTML = `<span${color ? ` style="color:${color}"` : ''}>${html}</span>${d ? `<b class="${d > 0 ? 'up' : 'down'}">Combat Power ${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString()}</b>` : ''}`;
    box.appendChild(el);
    gearToastLines.push(el);
    while (gearToastLines.length > 4) gearToastLines.shift().remove();
    setTimeout(() => el.classList.add('fade'), 3200);
    setTimeout(() => {
      el.remove();
      const i = gearToastLines.indexOf(el);
      if (i >= 0) gearToastLines.splice(i, 1);
    }, 4000);
  }
  let lastGapNote = 0; // (0.61) when the level-gap reminder last showed
  function hintOnce(key, text, seconds) {
    if (hints[key]) return;
    hints[key] = true;
    hud.hint(text, seconds);
  }

  // The Asker's offer panel (0.40)
  let askerTimer = null;
  function askerOffer(time) {
    const el = $('asker-offer');
    el.classList.remove('hidden');
    let left = Math.ceil(time);
    $('ask-time').textContent = `${left}s`;
    clearInterval(askerTimer);
    askerTimer = setInterval(() => {
      left--;
      $('ask-time').textContent = left > 0 ? `${left}s` : '';
      if (left <= 0) hideAsker();
    }, 1000);
  }
  function hideAsker() {
    clearInterval(askerTimer);
    $('asker-offer').classList.add('hidden');
  }
  function answerAsker(pick) {
    world.command({ type: 'askerAnswer', pick });
    hideAsker();
  }
  for (const b of document.querySelectorAll('#asker-offer button')) b.addEventListener('click', () => answerAsker(b.dataset.pick));

  function handleEvent(ev) {
    if (opening.active) opening.event(ev); // (1.73)
    renderer.onEvent(ev, world);
    cine.event(ev, world); // (1.83) a boss's entrance, turns, staggers and fall
    voiceEvent(ev); // (0.99)
    const p = world.player;
    switch (ev.type) {
      case 'waveStart':
        $('ring-bank').classList.add('hidden'); // (0.59) pushed on
        tune();
        hud.banner(`Wave ${ev.n}`, ev.boss ? `An echo of ${ev.bossName} rises` : ev.n === 1 ? 'The stones remember' : '');
        if (ev.n === 1) hintOnce('ring', 'The Echo Ring calls up what the mountain remembers. Echoes fall like anything else; they just keep coming.', 9);
        sfx.wave(ev.boss);
        if (ev.n === 1) hintOnce('move', 'Right-click the ground to move. Right-click an enemy to attack it.', 7);
        if (ev.boss) hintOnce('boss', 'Parry the boss three times to break its guard. Get clear of the red slam.', 9);
        break;
      case 'waveClear': {
        tune();
        if (settings.autoWave && world.mode === 'arena') autoWaveAt = performance.now() + 900; // (0.62) push on by itself
        if (world.trial) {
          hud.banner(`Floor ${ev.n} cleared`, watching ? `${watching.name}'s run` : `The Weekly Echo · ${trialClock(world.ticks)}`);
          sfx.clear();
          break;
        }
        const record = world.mode === 'arena' && !net && !stale && recordWave(world.cls, world.player.spec, ev.n);
        const skill = [ev.flawless ? 'Flawless: double gold, a potion and an augment reroll' : '', ev.swift ? `Swift (${ev.secs}s, par ${ev.par}s): +50% gold` : ''].filter(Boolean).join(' · ');
        hud.banner(ev.flawless && ev.swift ? 'Flawless and Swift' : ev.flawless ? 'Flawless' : ev.swift ? 'Swift' : ev.boss ? 'The Warden falls' : 'Wave cleared', `+${ev.gold} gold${skill ? ' · ' + skill : ''}${ev.boss ? ' · checkpoint saved' : ''}${record ? ' · a new record in the Hall of Echoes' : ''}`);
        if (ev.flawless) sfx.levelUp();
        sfx.clear();
        persist();
        break;
      }
      case 'noTarget':
        sfx.denied();
        hud.float(renderer, ev.x, 3.0, ev.z, ev.why === 'wounds' ? 'No wounded enemy in reach' : 'No enemy in reach', 'word warn'); // (1.74.26) Quiet Sheath
        break;
      case 'augmentOffer':
        offerAt = performance.now() + 1100; // let the "wave cleared" banner land first
        break;
      case 'augmentsAll':
        hud.banner(`All ${ev.n} augments are yours`, 'You were owed more picks than there are augments left to take, so you have every one.');
        break;
      case 'augmentTaken':
        sfx.augment();
        hud.banner(AUGMENTS[ev.id].name, keyed(AUGMENTS[ev.id].desc));
        if (mode === 'augment') setMode('play');
        break;
      case 'windup':
        if (ev.parryable) hintOnce('parry', 'When an enemy flashes white, press SPACE to parry.', 8);
        else hintOnce('red', 'Red attacks cannot be parried. Walk out of the red area, or dash through with E.', 8);
        break;
      case 'parryStart':
        sfx.parryStart();
        break;
      case 'parry':
        sfx.parry(ev.perfect);
        hud.float(renderer, ev.x, 3.1, ev.z, ev.perfect ? 'Perfect parry' : 'Parry', ev.perfect ? 'word perfect' : 'word');
        hud.screenFlash(ev.perfect ? 0.3 : 0.12);
        hud.flashSlot('parry');
        freeze = 0.06;
        break;
      case 'slowStart':
        sfx.slow();
        hintOnce('slow', 'A perfect parry slows every enemy. You still move at full speed.', 5);
        break;
      case 'parryWhiff':
        sfx.whiff();
        break;
      case 'parryNotReady':
        sfx.denied();
        break;
      case 'unparryable':
        hud.float(renderer, ev.x, 3.1, ev.z, "Can't parry red", 'word warn');
        break;
      case 'air': // (2.13.0) launched, or slammed down (sim/juggle.js); the renderer draws the dust
        if (ev.thud) sfx.impact();
        else if (ev.launch) { hud.float(renderer, ev.x, 3.4, ev.z, 'Launched', 'word stun'); hintOnce('air', 'Launched: it cannot act while it is in the air, and every blow that lands keeps it up longer and lands harder. A heavy blow slams it down.', 6); }
        break;
      case 'stagger':
        sfx.stagger();
        if (!ev.air) hud.float(renderer, ev.x, 3.4, ev.z, 'Stunned', 'word stun'); // (2.13.0) a launch says so itself
        hintOnce('stun', 'Stunned enemies take 50% more damage. Strike now.', 5);
        break;
      case 'postureHit':
        hud.float(renderer, ev.x, 4.2, ev.z, 'Guard cracked', 'word stun');
        break;
      case 'buff':
        hud.float(renderer, ev.x, 3.2, ev.z, ev.name, 'word perfect');
        sfx.cast('r');
        break;
      case 'ironAnswer':
        hud.float(renderer, ev.x, 3.0, ev.z, 'Iron Answer', 'word perfect');
        sfx.parry(true);
        hud.screenFlash(0.3);
        freeze = Math.max(freeze, 0.08);
        break;
      case 'lastBreath':
        hud.float(renderer, ev.x, 3.0, ev.z, 'Last Breath', 'word perfect');
        sfx.levelUp();
        hud.screenFlash(0.45);
        break;
      case 'frostShatter':
        hud.float(renderer, ev.x, 3.0, ev.z, 'Shatter', 'word');
        sfx.shatter();
        break;
      case 'reflect':
        sfx.ping(); // (0.72)
        hud.float(renderer, ev.x, 2.6, ev.z, 'Returned', 'word');
        break;
      case 'perfectDodge':
        sfx.dodge();
        hud.float(renderer, ev.x, 3.0, ev.z, 'Perfect dodge', 'word perfect');
        hud.flashSlot('e');
        hintOnce('dodge', `Dodging an attack with ${world.kit.e.name} gives you ${world.kit.e.name} back almost at once.`, 5);
        break;
      case 'dodge':
      case 'dodged': // (1.31.4) the incarnate god rolling through a blow says so too
        hud.float(renderer, ev.x, 2.8, ev.z, 'Dodged', 'word');
        break;
      // (1.31.4) things that happened without a word (found by test/contract/presentation.test.mjs)
      case 'respawn':
        hud.feedText(`You wake in ${world.map ? world.map.name : 'town'}.`);
        break;
      case 'skillPoint':
        if (!ev.ally) { sfx.rankUp(); hud.feedText(`A skill point earned (${ev.have} to spend).`); }
        break;
      case 'petNamed':
        if (!ev.ally) { sfx.ui(); hud.feedText(ev.name ? `Your companion answers to ${ev.name} now.` : 'Your companion has no name again.'); }
        break;
      case 'recalled':
        if (!ev.ally) { sfx.pickup(ev.rarity); gearToast(`Recalled ${ev.name}`, RARITIES[ev.rarity] && RARITIES[ev.rarity].color); }
        break;
      case 'unequip':
        if (!ev.ally) { sfx.ui(); gearToast(ev.bag ? `Took off ${itemName(ev.item)}: it is in your bag` : `Stowed ${itemName(ev.item)}`, RARITIES[ev.item.rarity] && RARITIES[ev.item.rarity].color); } // (1.102) `bag`: an ordinary piece, taken off by a double-click
        break;
      case 'cdReset':
        hud.flashSlot(ev.slot);
        break;
      case 'lightning':
        sfx.lightning();
        break;
      case 'multiKill': { // (2.14.6) MapleStory's Multi Kill: the count and its bonus, over the fight, one line a sweep
        if (ev.ally) break; // (a friend's is theirs to see)
        if (!mkEl) { mkEl = document.createElement('div'); mkEl.id = 'multi-kill'; document.body.appendChild(mkEl); }
        mkEl.innerHTML = `<b>Multi Kill</b><i>×${ev.n}</i><small>+${shortNum(ev.exp)} EXP</small>`;
        mkEl.classList.remove('on'); void mkEl.offsetWidth; mkEl.classList.add('on');
        clearTimeout(mkT); mkT = setTimeout(() => mkEl.classList.remove('on'), 1600);
        if (ev.n >= 3) sfx.note('bells', 72 + Math.min(12, (ev.n - 3) * 2), { vol: 0.22, dur: 0.5 }); // a step up the scale each one more
        break;
      }
      case 'combo': { // (2.15.2) the kill streak: its count, and how near the next orb is; gone when the streak lapses
        if (ev.ally || (net && ev.hero !== undefined && ev.hero !== net.pid)) break;
        if (ev.n < 5) break;
        let el = $('combo-count');
        if (!el) { el = document.createElement('div'); el.id = 'combo-count'; el.innerHTML = '<span class="cc-word">Combo</span><b></b><i><s></s></i>'; document.body.appendChild(el); }
        el.querySelector('b').textContent = ev.n;
        el.querySelector('s').style.width = `${((ev.n % ev.every) / ev.every) * 100}%`;
        el.classList.toggle('big', ev.n >= 300);
        el.classList.add('on'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        clearTimeout(comboT); comboT = setTimeout(() => el.classList.remove('on'), ev.window * 1000);
        break;
      }
      case 'orbDrop': // (2.15.2) an EXP orb: a rising chime (higher for a richer one)
        if (net && ev.hero !== undefined && ev.hero !== net.pid) break;
        if (!tutSeenSet().has('combo') && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(400, () => { if (mode === 'play') teach('combo'); }); // the first one: what it is
        sfx.note('bells', { blue: 79, violet: 83, red: 86, gold: 91 }[ev.tier] || 79, { vol: 0.3, dur: 0.9, wet: 0.4 });
        hud.feedText(`Combo ${ev.n}: an EXP orb fell. Walk over it.`);
        break;
      case 'orbGot':
        if (net && ev.hero !== undefined && ev.hero !== net.pid) break;
        sfx.note('bells', { blue: 84, violet: 88, red: 91, gold: 96 }[ev.tier] || 84, { vol: 0.32, dur: 0.6 }); sfx.coins();
        break;
      case 'orbGone':
        break;
      case 'undying':
        sfx.levelUp();
        hud.screenFlash(0.4);
        hud.float(renderer, ev.x, 3.2, ev.z, 'Undying', 'word perfect');
        break;
      case 'damage':
        if (ev.who === 'enemy') {
          if (!ev.dot && !ev.ally && !ev.troop && settings.showCombo !== false) comboHit(false); // (1.14) the combo counter
          if (!ev.dot) sfx.hit(ev.crit, ev.school);
          if (!ev.dot && !ev.ally && !ev.troop) { const fe = world.enemies.find((x) => x.id === ev.id); if (fe && !fe.dead) sfx.hurtCry(ev.id, deathVoice(fe.type, fe.def)); } // (2.14.7) its own hurt sound
          // (1.23) a burn's tick: a fire number, bigger and hotter the fuller the burn (tiers 1 to 4, 'blaze' at the cap)
          const burnCls = ev.burn != null ? ` burn burn${1 + Math.min(3, Math.floor(ev.burn * 4))}${ev.burn >= 0.999 ? ' blaze' : ''}` : '';
          // (2.12.4) your own hits in your damage skin (sim/dmgskins.js), stacked per enemy; a friend's in the default
          const skin = ev.ally || ev.troop ? 'classic' : (world.player && world.player.dmgSkin) || 'classic';
          if (showNumber(ev)) hud.float(renderer, ev.x, 2.3 + (ev.burn || 0) * 0.8, ev.z, (ev.burn != null ? '🔥' : '') + shortNum(ev.amount), (ev.crit ? 'crit' : ev.dot && !burnCls ? 'dot' : '') + burnCls + (ev.far ? ' far' : '') + (ev.amount >= 1e5 ? ' huge' : '') + (burnCls || ev.dot ? '' : ` dmg skin-${skin} k-${ev.school || 'phys'}`) + (ev.heavy ? ' heavy' : ''), ev.dot || burnCls ? null : ev.id);
        } else {
          if (autoWalk && !ev.ally) { autoWalk.struck = (autoWalk.struck || 0) + 1; const P = world.player; if (autoWalk.struck >= 3 || (P && P.hp < P.stats.maxHp * 0.6)) stopAutoWalk('The walk stopped: you are under attack.'); } // (2.14.6; 2.14.18: a graze on the way does not stop it, a fight does)
          sfx.hurt();
          hud.float(renderer, ev.x, 2.6, ev.z, '-' + shortNum(ev.amount), 'hurt');
        }
        break;
      case 'heal':
        hud.float(renderer, ev.x, 2.8, ev.z, '+' + ev.amount, 'heal');
        break;
      case 'mend': { // (1.104) a skill's chance to restore health or mana came up (sim/mend.js)
        if (ev.hp > 0) hud.float(renderer, ev.x, 3.0, ev.z, '+' + shortNum(ev.hp), 'heal mend');
        if (ev.mp > 0) hud.float(renderer, ev.x, 3.4, ev.z, '+' + shortNum(ev.mp), 'mana mend');
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        const k = world.kit && world.kit[ev.key];
        hintOnce('mend', `${k ? k.name : 'That skill'} restored ${[ev.hp > 0 ? 'health' : '', ev.mp > 0 ? 'mana' : ''].filter(Boolean).join(' and ')}: some skills have a small chance to, each time they land. Your Passives (beside the skill bar) list which.`, 9);
        break;
      }
      case 'bloodOath':
        sfx.oathOn(); // (0.72)
        hud.screenFlash(0.15);
        break;
      case 'debt': // (1.59) the Assassin's Debt, opened
        renderer.chainFx({ spec: 'assassin', x: ev.x, z: ev.z, radius: 1.2 });
        break;
      case 'runDraw': // (1.58) Running Draw: a charge loaded by running
        hud.float(renderer, ev.x, 2.7, ev.z, '\u27A4'.repeat(ev.n), 'chain');
        break;
      case 'castBroken': // (1.70.1) stunned out of a cast
        hud.feedText(`${ev.name || 'Your cast'} was interrupted.`);
        sfx.denied();
        break;
      case 'afterimage': // (1.67) the Samurai's still image
        renderer.afterimageFx(ev, world, (ev.pid || 0) === myPid());
        break;
      case 'cask': // (1.67) the Corsair's powder casks
        renderer.caskFx(ev);
        if (ev.k === 'boom') sfx.impact();
        break;
      case 'fishCast': // (1.66)
        renderer.fishCast(ev, ev.pid === myPid());
        if (ev.pid === myPid()) { sfx.lob(); fishHud('wait'); }
        break;
      case 'fishEnd':
        renderer.fishEnd(ev);
        if (ev.pid === myPid()) fishHud(null);
        break;
      case 'fishBite':
        renderer.fishBite(ev);
        hud.float(renderer, ev.x, 1.6, ev.z, '!', 'chain big');
        sfx.ping();
        fishHud('bite', ev);
        break;
      case 'fishFight': // (1.70) it fights: another pull
        renderer.fishBite(ev);
        hud.float(renderer, ev.x, 1.8, ev.z, ev.stage + 1 >= ev.of ? 'Land it!' : 'It fights!', 'chain big');
        sfx.ping();
        fishHud('bite', ev);
        break;
      case 'leyOff': // (1.71.5) the Ley Mage puts her circle away
        if (ev.pid != null && ev.pid !== myPid()) break;
        renderer.vfx && renderer.vfx.emit({ x: ev.x, y: 0.4, z: ev.z, n: 18, frame: 14, color: 0xd8c8ff, color2: 0x6a50ff, size: 0.45, life: 0.6, speed: 2, spread: ev.r * 0.8, up: 2, drag: 2 });
        hud.feedText('Ley Circle put away: Ley Step blinks where you aim.');
        sfx.ui();
        break;
      case 'fishPress': { // (1.71.3) Bad, Good or Perfect, said the moment you press
        if (ev.pid != null && world.cur && ev.pid !== myPid()) break;
        const el = $('fish-hud'), g = el && el.querySelector('.fh-grade');
        const word = { bad: 'Bad', good: 'Good', perfect: 'Perfect!' }[ev.grade] || '';
        if (g) { g.textContent = word; g.className = 'fh-grade ' + ev.grade; void g.offsetWidth; g.classList.add('pop'); }
        gradePop(ev.grade); // (1.71.4) and big, in the middle of the screen: the press was registered, and how
        hud.float(renderer, ev.x, 2, ev.z, word, ev.grade === 'perfect' ? 'chain big' : ev.grade === 'good' ? 'chain' : '');
        if (ev.grade === 'perfect') renderer.onPerfectCue && renderer.onPerfectCue(2); else if (ev.grade === 'bad') sfx.denied(); else sfx.ui();
        break;
      }
      case 'fishNo': // (1.74.29) no cast in a fight
        if (ev.why === 'combat' && ev.pid === myPid()) { hud.float(renderer, world.player.x, 2.6, world.player.z, "Can't fish in a fight", 'word warn'); hud.feedText("You can't fish while fighting: wait a moment after the last blow."); sfx.denied(); }
        break;
      case 'fishStop':
        if (ev.why === 'away') hud.feedText('It got away: press while the marker is on the bar.');
        else if (ev.why === 'thrown') { hud.feedText('It threw the hook: two pulls missed the gold.'); sfx.denied(); }
        else if (ev.why === 'struck') hud.feedText('Struck: your line is in.');
        break;
      case 'fishCaught': {
        fishAgain = performance.now() + 12000;
        if (ev.chest) { renderer.fishSplash(ev, 0xffd98a, true); fishCard({ chest: ev.chest }); sfx.questTick(); break; }
        const K = FISH_BY_ID[ev.id], col = parseInt(FISH_COLOR[ev.rarity].slice(1), 16);
        renderer.fishSplash(ev, col, ev.rarity >= 2 || ev.first);
        const pay = [`+${ev.gold.toLocaleString()} gold`, ev.plums ? `+${ev.plums} Ember Plum${ev.plums === 1 ? '' : 's'}` : '', ev.tokens ? `+${ev.tokens} Wish Token${ev.tokens === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
        const what = `${FISH_RARITY[ev.rarity]} · ${ev.cm} cm${ev.record && !ev.first ? ' (your longest)' : ''}${ev.perfect ? ' · perfect hook' : ''}`;
        fishCard({ K, ev, pay });
        // (1.70) Ko Ko: "overlapping popups". The card is the pop-up; the gold banner no longer comes up behind it.
        hud.feedText(`${ev.name}: ${what} · ${pay}`);
        hud.float(renderer, ev.x, 1.8, ev.z, ev.name, ev.rarity >= 2 ? 'chain big' : 'chain');
        if (ev.first || ev.rarity >= 2) sfx.questDone(); else sfx.questTick();
        if (!$('fishbook').classList.contains('hidden')) renderFishbook();
        break;
      }
      case 'trove': { // (1.74) a subclass's collection (sim/troves.js): a meeting begins, a step, the moment, found, lost
        const W = troveWords(ev, world), col = ev.rarity != null ? parseInt(TROVE_COLOR[ev.rarity].slice(1), 16) : 0xffd98a;
        if (ev.what === 'coming') {
          if (W.rare) hud.rare(W.banner[0], W.banner[1], 'trove'); else hud.banner(W.banner[0], W.banner[1]);
          if (ev.x != null && !troveArrive(renderer.vfx, { spec: ev.spec, x: ev.x, z: ev.z, secs: 3, color: col }, (k) => { renderer.shake = Math.max(renderer.shake || 0, k); })) renderer.wyrmOmen({ x: ev.x, z: ev.z, secs: 3, color: col }); // (2.15.2) each subclass's own arrival (render/spawnfx.js)
          sfx.breath(); sfx.ping();
          // (1.74.17) and what to do, as the wyrm's catch is told (Ko Ko: "doesn't say what to do ... no tip like the dragon catching").
          // (1.102) The steps under the map's name say it now, one at a time (trovePrompt): the long tip at the bottom said
          // the same thing a third way, and is kept only for a seed, which has no steps card
          if (ev.kind === 'grow') { const tip = troveTip(ev, (k) => (k === 'Space' ? 'Space' : slotKey(k) || k)); if (tip) hud.hint(tip, 12); }
        }
        else if (ev.what === 'found') { hud.rare(W.rare[0], W.rare[1], 'trove'); renderer.wyrmCheer({ x: ev.x, z: ev.z, color: col }); hud.screenFlash(0.2); if (ev.first) sfx.eternalFanfare(); else sfx.questDone(); hud.float(renderer, ev.x, 3.2, ev.z, `+${ev.gold} gold`, 'chain'); }
        else if (ev.what === 'lost') { hud.hint(W.hint, 7); sfx.tone && sfx.tone(330, 0.2, { type: 'sine', vol: 0.06 }); }
        else if (ev.what === 'cue') { hud.screenFlash(0.25); hud.float(renderer, ev.x, 4.2, ev.z, 'NOW!', 'chain big'); sfx.slam(); }
        else if (ev.what === 'step') { if (ev.x != null && ev.kind !== 'grow' && ev.kind !== 'map') hud.float(renderer, ev.x, 3.6, ev.z, ev.need ? `${ev.n} / ${ev.need}` : ev.kind === 'shade' ? 'There!' : ev.kind === 'kindle' ? 'Not all the way round' : ev.kind === 'dowse' ? `${ev.far} m off` : ev.kind === 'draw' && ev.phase === 'early' ? 'Too soon: wait for NOW' : ev.kind === 'draw' && ev.phase === 'late' ? 'Too late: again' : ev.kind === 'edge' && ev.held ? 'It will not fall while you are above half health' : '', 'chain'); sfx.ping(); }
        else if (ev.what === 'held') { hud.rare(W.banner[0], W.banner[1], 'trove'); sfx.ping(); } // (1.101) due in a crowd: it waits
        else if (W.banner) { hud.banner(W.banner[0], W.banner[1]); sfx.ping(); }
        else if (W.hint) hud.hint(W.hint, 5);
        if (!$('trove').classList.contains('hidden')) renderTrove();
        hud.trackHtml = null;
        break;
      }
      case 'wyrmComing': { // (1.65) Ko Ko: "a big announcement in the map that a dragon is spawning soon before actually spawning"
        const c = WYRM_COLOR[ev.rarity];
        hud.rare(`A wild ${ev.name} is coming`, `${WYRM_RARITY[ev.rarity]} wyrm${ev.owned ? ' (one you already fly: wear it down for a chest and Ember Plums)' : ''}. It lands in ${ev.secs} seconds, where the ring closes.`, 'wyrm');
        renderer.wyrmOmen({ x: ev.x, z: ev.z, secs: ev.secs, color: parseInt(c.slice(1), 16) });
        wyrmDue = { x: ev.x, z: ev.z, until: performance.now() + ev.secs * 1000 + 800 };
        sfx.breath(); sfx.ping();
        break;
      }
      case 'wyrmWild': // (1.61) a wild wyrm is drawn out: never missed. (1.65) It has been announced: now it lands.
        renderer.wyrmLand({ x: ev.x, z: ev.z, color: parseInt(WYRM_COLOR[ev.rarity].slice(1), 16) });
        hud.screenFlash(0.18); sfx.slam();
        hud.hint(`It cannot be killed. Wear the ${ev.name} down to a tenth of its health, then press ${(slotKey('b1') || 'D')} (Circling Wyrm) on it.`, 9);
        wyrmDue = null;
        break;
      case 'wyrmSpent':
        wyrmPrompt(ev);
        hud.float(renderer, ev.x, 5, ev.z, 'Spent', 'chain big');
        sfx.ping();
        break;
      case 'wyrmCaught': {
        wyrmPrompt(null);
        const col = parseInt(WYRM_COLOR[ev.rarity].slice(1), 16);
        if (ev.eternal) { hud.rare('The Evenstar Drake', 'All five Immortal wyrms fly with you, and they are one. Open the Roost (Menu) to fly it.', 'wyrm'); renderer.wyrmCheer({ x: ev.x, z: ev.z, color: col }); sfx.eternalFanfare(); break; }
        renderer.wyrmCaughtFx({ eid: ev.eid, x: ev.x, z: ev.z, color: col });
        hud.rare(ev.owned ? `${ev.name} calmed` : `${ev.name} is yours`, ev.owned ? `It left a chest and ${ev.plums} Ember Plums where it lay.` : `${WYRM_RARITY[ev.rarity]} wyrm, caught for your account. It left a chest and ${ev.plums} Ember Plums. Fly it from the Roost (Menu).`, ev.owned ? 'wyrmAgain' : 'wyrm');
        hud.screenFlash(0.22);
        if (ev.owned) sfx.questDone(); else sfx.eternalFanfare();
        hud.float(renderer, ev.x, 3.2, ev.z, `+${ev.plums} Ember Plums`, 'chain');
        break;
      }
      case 'wyrmFled':
        wyrmPrompt(null);
        hud.feedText(`The wyrm shook itself awake and flew off. It has not gone far: it comes again after ${ev.back || 12} more enemies.`);
        break;
      case 'wyrmHeld': // (1.101) due in a crowd: it waits until that is over
        hud.rare(`A wild ${ev.name} has seen you`, `It will wait until ${ev.why === 'boss' ? 'the boss has fallen' : ev.why === 'breach' ? 'the Breach is over' : 'this is over'}, then come.`, 'wyrm');
        sfx.ping();
        break;
      case 'wyrmSign': // (1.65) a sign-bearer fell
        hud.float(renderer, ev.x, 2.6, ev.z, '+1 Ember Plum', 'chain');
        renderer.chainFx({ spec: 'sharpshooter', x: ev.x, z: ev.z, radius: 1.8 });
        break;
      case 'wyrmShort':
        hud.feedText(`It eats ${ev.need} Ember Plum${ev.need === 1 ? '' : 's'} for its next level (you have ${ev.have}). Sign-bearers drop them, and every wild wyrm leaves some.`);
        break;
      case 'wyrmFed':
        renderer.chainFx({ spec: 'sharpshooter', x: ev.x, z: ev.z, radius: 2.4 });
        sfx.upgrade();
        if (ev.lv % 10 === 0) hud.banner(`${WYRM_BY_ID[ev.id].name} · level ${ev.lv}`, ev.lv >= WYRM.maxLv ? 'Fully grown: its stats in full.' : 'It grows.');
        break;
      case 'wyrmChanged':
        if (!$('roost').classList.contains('hidden')) renderRoost();
        break;
      case 'primed': // (1.62) a kit's mark, laid afresh: its name and a ring in the kit's own light
        hud.float(renderer, ev.x, 2.5, ev.z, ev.name, 'chain');
        renderer.chainFx({ spec: ev.spec, x: ev.x, z: ev.z, radius: 1.4 });
        break;
      case 'leyMark': // (1.57) the Ley Lance's mark, laid
        renderer.chainFx({ spec: 'leymage', x: ev.x, z: ev.z, radius: 1.4 });
        break;
      case 'woundHeal': // (2.15.4) an Open Wound mended the Berserker: a green number over him, a soft wet chime
        if (ev.ally || (net && ev.hero !== undefined && ev.hero !== net.pid)) break;
        hud.float(renderer, ev.hx, 3.2, ev.hz, `+${ev.amount}`, 'heal');
        sfx.note('bells', 72, { vol: 0.16, dur: 0.3 });
        break;
      case 'pair': // (2.15.2) a skill pair (sim/pairs.js): its name over the enemy, a heavy sound; its blow after, a lighter one
        if (ev.ally) { if (!ev.again) sfx.ping(); break; }
        if (!ev.again) { hud.float(renderer, ev.x, 3.6, ev.z, ev.name, 'chain big pair'); sfx.hit(true); sfx.note('bells', 67, { vol: 0.25, dur: 0.5 }); renderer.shake = Math.max(renderer.shake || 0, 0.45); }
        else sfx.hit(false);
        break;
      case 'pairMark':
        if (ev.ally) break;
        hud.float(renderer, ev.x, 2.6, ev.z, ev.mark, 'chain pairmark');
        sfx.note('bells', 76, { vol: 0.14, dur: 0.25 });
        if (!tutSeenSet().has('pairs') && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(500, () => { if (mode === 'play') teach('pairs'); });
        break;
      case 'chain': // (1.55) a chain reaction: its name over the enemy, its light, its sound
        if (!ev.again) hud.float(renderer, ev.x, ev.big ? 3.4 : 2.9, ev.z, ev.name, 'chain' + (ev.big ? ' big' : '') + (ev.follow ? ' follow' : '')); // (1.72) a follow-up's name in blue (once: not again for its blow)
        if (!ev.follow || ev.n > 1 || ev.to) renderer.chainFx(ev); // (a twist as it begins is a word over you, not a burst)
        if (ev.big) { sfx.hit(true); renderer.shake = Math.max(renderer.shake || 0, 0.5); } else sfx.ping();
        break;
      case 'qStep': // (2.7.0) Q's string (sim/qstring.js): taught the first time it is pressed
        if (!ev.ally && ev.n === 1 && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(600, () => { if (mode === 'play') teach('qstring'); });
        break;
      case 'sig': // (1.36) a signature skill's moments, heard
        if (!ev.ally && ev.sig === 'moons') { if (ev.k === 'cast') sfx.note('bells', 84, { vol: 0.2, dur: 0.5 }); else if (ev.k === 'cut') sfx.hit(false); else if (ev.k === 'burst') { sfx.hit(true); renderer.shake = Math.max(renderer.shake || 0, 0.5); } } // (2.15.4) Hundred Moons
        // (2.15.4) Ko Ko: "berserker's s skill is hard to understand from just using it": seized, the hero is told what
        // next in big words over his head (no tooltip needed)
        if (!ev.ally && ev.sig === 'flail' && ev.k === 'grab' && world && world.player && !(net && ev.hero !== undefined && ev.hero !== net.pid)) hud.float(renderer, world.player.x, 4, world.player.z, `Swinging it! ${slotKey(ev.slot) || 'S'} again: throw it where you aim`, 'chain pairmark');
        if (!ev.ally && ev.k === 'cast' && (ev.sig === 'tripline' || ev.sig === 'bank') && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(700, () => { if (mode === 'play') teach(ev.sig === 'bank' ? 'bankshot' : 'tripline'); }); // (2.7.1)
        if (!ev.ally && ((ev.k === 'cast' && ev.sig === 'fissure') || (ev.k === 'grab' && ev.sig === 'flail')) && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(2600, () => { if (mode === 'play') teach(ev.sig === 'flail' ? 'flailswing' : 'earthsplitter'); }); // (2.9.0) (after the carve, not over it)
        if (!ev.ally && ev.sig === 'sigil' && ev.k === 'mark' && ev.n === 1 && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(400, () => { if (mode === 'play') teach('magekit'); }); // (2.11.0)
        if (!ev.ally && ev.sig === 'sigil' && ev.k === 'close') sfx.hit(true); // (2.11.0)
        if (!ev.ally && ev.sig === 'pick' && ev.k === 'steal') hud.feedText(`You lifted its ${ev.name || 'blow'}: press ${slotKey(ev.slot) || 'it'} again to throw it back.`); // (2.10.0)
        if (!ev.ally && ((ev.k === 'cast' && ev.sig === 'pick') || (ev.k === 'cast' && ev.sig === 'swap')) && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(1500, () => { if (mode === 'play') teach(ev.sig === 'swap' ? 'shadowswap' : 'pickpocket'); }); // (2.10.0)
        if (ev.k === 'cast' || ev.k === 'sink') (ev.sig === 'leywalk' ? sfx.blink() : sfx.swing());
        if (ev.k === 'shot' && ev.sig === 'draw') sfx.whoosh(1.9, ev.ally ? 0.06 : 0.12, 0); // (2.15.0) Long Draw's quick arrows
        if (ev.k === 'burst' && ev.sig === 'hound') { sfx.impact(); sfx.hit(true); } // (2.15.0) the wyrm's dive
        if (ev.k === 'cast' && ev.sig === 'wounds' && !ev.ally) sfx.sheathe(); // (1.74.24) the hiss and the click home
        else if (ev.k === 'mark' || ev.k === 'flow') sfx.ping(); // (1.44) a chain or a cancel rings
        else if (ev.k === 'wind') sfx.swing();
        else if (ev.k === 'hop' || ev.k === 'wound' || ev.k === 'crash' || ev.k === 'catch' || ev.k === 'bind' || ev.k === 'grab' || ev.k === 'trip' || ev.k === 'struck' || ev.k === 'heave') sfx.hit(ev.k === 'crash' || ev.k === 'catch' || ev.k === 'grab' || ev.k === 'heave'); // (2.7.1) a trip on the Archer's rope; (2.9.0) the Warrior's swing
        else if (ev.k === 'throw' || ev.k === 'swap') sfx.swing(); // (2.9.0); (2.10.0)
        else if (ev.k === 'steal' || ev.k === 'return' || ev.k === 'shatter') sfx.hit(true); // (2.10.0); (2.13.2) Shatter
        else if (ev.k === 'rip') sfx.swing(); // (2.13.2) Fan of Knives ripped back
        else if (ev.k === 'spark') sfx.ping(); // (2.13.3) Spark Lance's spark
        else if (ev.k === 'caged') sfx.hit(false); // (2.13.4) thrown back into Arrow Storm
        else if (ev.k === 'markPop') { sfx.hit(true); if (!ev.ally) hud.float(renderer, ev.x, 3.4, ev.z, 'Marked', 'word warn'); } // (2.13.2) Flying Dagger's mark
        else if (ev.k === 'gift') sfx.potion();
        else if (ev.sig === 'double' && (ev.k === 'hop' || ev.k === 'miss')) { const dd = world.kit[ev.of]; if (!ev.ally) hud.feedText(ev.k === 'hop' ? `The die shows ${ev.roll}: ${dd ? dd.name : 'it'} twice.` : `The die shows a one: ${dd ? dd.name : 'it'} only once, and back in half the time.`); if (ev.k === 'hop') sfx.ping(); else sfx.swing(); } // (1.43) Double or Nothing
        else if (ev.k === 'strike' || ev.k === 'burst' || ev.k === 'erupt' || ev.k === 'crashland' || ev.k === 'land' || ev.k === 'after' || ev.k === 'drag' || ev.k === 'slam' || ev.k === 'pull' || ev.k === 'meet' || ev.k === 'close') { sfx.impact(); if (ev.kills > 0) sfx.rankUp(); }
        break;
      case 'masteryAuto': { // (1.35) a mastery's key switches its self-casting off and on: say which
        const md = world.kit[ev.slot];
        if (md && (ev.passive || md.passive)) hud.feedText(ev.on ? `${md.name} is on again.` : `${md.name} is switched off (press its key again to switch it on).`); // (1.54)
        else if (md) hud.feedText(ev.on ? `${md.name} casts itself again when it is ready.` : `${md.name} waits: it no longer casts itself (press its key again to let it).`);
        break;
      }
      case 'deathMark':
        sfx.deathMark();
        break;
      case 'bloodCost':
        hud.float(renderer, ev.x, 2.6, ev.z, '-' + ev.amount, 'blood');
        break;
      case 'bloodied':
        if (ev.on) hud.float(renderer, ev.x, 3.2, ev.z, 'Bloodied', 'word blood');
        break;
      case 'shatter':
        sfx.cast('w');
        break;
      case 'markPop':
        sfx.impact();
        hud.float(renderer, ev.x, 3.0, ev.z, ev.amount, 'crit mark');
        break;
      case 'mark':
        hud.float(renderer, ev.x, 3.4, ev.z, 'Marked', 'word mark');
        break;
      case 'iceGuard':
        sfx.iceWall(); // (0.72) Glacier Spin
        break;
      case 'buffEnd':
        if (/Oath/.test(ev.name || '')) sfx.oathOff(); // (0.72)
        break;
      case 'shadowSwap':
        sfx.cast('e');
        break;
      case 'wallShatter':
        sfx.impact();
        break;
      case 'wallRise':
        sfx.slam();
        sfx.iceWall(); // (0.72) and the ice in it
        break;
      case 'swing':
        sfx.swing();
        break;
      case 'cast':
        if (ev.lunge && !ev.ally && !tutSeenSet().has('lunge') && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(400, () => { if (mode === 'play') teach('lunge'); }); // (2.15.5) the Q lunge, the first time
        if (ev.slot === 'dodge') {
          sfx.cast('e'); // (0.89) the incarnate god's roll (no slot on the bar)
          break;
        }
        if (ev.seraph) sfx.seraph(ev.seraph); // (0.93) the Seraph's own
        else if (ev.seraphRel) {
          /* (0.93) the gathered skill landing: seraphFx sounds it */
        } else if (world.player && world.player.possess && !ev.echo && ev.slot === 'e' && ev.fx === 'dash') sfx.seraph('glide');
        else if (ev.fx === 'wyrmshot') {
          sfx.dragonScream(ev.k || 0, !!ev.perfect); // (1.16.18) Dragonsight's great shot
          if (!ev.echo && ev.full) hud.screenFlash(ev.perfect ? 0.35 : 0.2);
          if (!ev.echo && !ev.ally) {
            // (1.16.24) how the timing went, said and heard: Perfect rings bright; early or late, a dull knock
            hud.drawResult(ev);
            if (ev.timing === 'perfect') { sfx.tone(2637, 0.35, { type: 'triangle', vol: 0.16 }); sfx.tone(3951, 0.45, { type: 'sine', vol: 0.1, delay: 0.05 }); sfx.tone(5274, 0.5, { type: 'sine', vol: 0.05, delay: 0.1 }); }
            else if (ev.timing === 'early' || ev.timing === 'late') { sfx.tone(196, 0.16, { type: 'square', vol: 0.08, slide: -60 }); sfx.noise(0.08, { vol: 0.15, freq: 400, type: 'lowpass' }); }
          }
        } else if (ev.fx === 'deadeye') {
          sfx.sniper(!!ev.echo); // (0.93: the shadow's copy quieter)
          if (!ev.echo) sfx.dragonScream(0.7, false); // (1.16.18) and the dragon in it screams
          if (!ev.echo) hud.screenFlash(0.25); // (0.81.3) the twin shadow's copy is quieter
        } else if (ev.fx === 'flare') { sfx.whoosh(1.5, 0.18, 0.2); sfx.ping(); // (2.15.0)
        } else if (ev.fx === 'focus') sfx.breath();
        else if (ev.fire) sfx.fireBreath(); // (0.72)
        else if (ev.pull) sfx.pullIn();
        else if (ev.fx === 'frenzy') sfx.oathOn();
        else if ((ev.slot === 'd' || ev.slot === 'f') && ev.fx === 'meteor') sfx.lob();
        else if (ev.echo || ev.shade) sfx.skill(ev.fx, 'q'); // (0.93) a shade's copy: never an ultimate's boom
        else sfx.skill(ev.fx, ev.slot, ev); // (0.93) each kind of skill its own sound, an ultimate heavier
        if (!ev.echo) hud.flashSlot(ev.slot);
        break;
      case 'seraphFx':
        // (0.93) the Seraph's skills landing, and its strike
        sfx.seraph({ descent: 'rise', choir: 'lance', halo: 'wings', hand: 'wind', rain: 'wind', ray: 'strike' }[ev.kind] || ev.kind); // (0.94: the new skills)
        if (ev.kind === 'lance' || ev.kind === 'wings') hud.flashSlot(ev.slot);
        break;
      case 'cloneStrike':
        if (ev.last) sfx.impact(); else sfx.hit(); // (0.81.3) Ember Clones
        break;
      case 'mirrorCrack':
        sfx.mirrorCrack();
        break;
      case 'mirrorBreak':
        sfx.shatter();
        hud.float(renderer, ev.x, 3, ev.z, 'Mirror shattered', 'word perfect');
        break;
      case 'impact':
        if (ev.seraph || ev.kind === 'hand') {
          sfx.seraph('descent'); // (0.93) the Seraph's Descent lands
          break;
        }
        if (ev.big) sfx.meteorImpact(ev.kind === 'starfall'); // (1.31.3) a mage's meteor, a Ley star
        else if (ev.kind === 'skyfall' || ev.kind === 'aftershock') sfx.impact();
        else sfx.slam();
        break;
      case 'strike':
        if (ev.shape === 'circle') sfx.slam();
        else if (ev.shape === 'shot') sfx.shoot();
        else sfx.swing();
        break;
      case 'death':
        sfx.death(ev.boss, deathVoice(ev.enemyType, ENEMIES[ev.enemyType]), Math.hypot(ev.x - world.player.x, ev.z - world.player.z)); // (2.14.0) each kind its own cry
        if (ev.gold > 0 && !ev.ally && !ev.boss && (ev.hero === undefined || ev.hero === (net ? net.pid : 0))) later(620, () => sfx.coins()); // (2.14.9) its coins reach you (your own kills: another's gold is theirs)
        if (comboN >= 3 && performance.now() < comboUntil && settings.showCombo !== false) comboHit(true); // (1.14) a kill in the combo
        // Ex Voto: a death close to your hero is one you helped with (in the Echo Ring, all of them).
        if (world.mode === 'arena' || Casebook.near(world.player, ev.x, ev.z, Casebook.RANGES.kill)) caseNote('kill', ev.enemyType, { remnant: ev.remnant, old: ev.old });
        break;
      case 'partyJoin':
        sfx.ui();
        hud.feedText(`${ev.name} joined the party`);
        if (world.treasureSense && world.treasureSense() > 1) hud.feedText(`Treasure Sense: with a Rogue in the party, Ore drops ${Math.round((world.treasureSense() - 1) * 100)}% more often for everyone.`); // (0.94)
        updateRoomBadge();
        break;
      case 'strangerHere': {
        // (1.87) someone you don't know, on the same road: a chance meeting
        const cn = CLASSES[ev.cls] ? CLASSES[ev.cls].name : '';
        hud.feedText(`${ev.name}${cn ? `, a level ${ev.level} ${cn},` : ''} is on this road too.`);
        hintOnce('strangers', 'You are not alone out here: everyone on this map walks the same road. Right-click another hero to wave, invite them to a party or see their gear. A foe you both strike pays you both.', 12);
        break;
      }
      case 'partyLeave':
        hud.feedText(`${ev.name} left the party`);
        updateRoomBadge();
        break;
      case 'mastered': {
        // (0.70.2) after the ending's own banner: what it means for the other classes
        const text = `Your other classes may now borrow a skill from the ${ev.specs.join(' and the ')}, as a mastery (${keyName(slotKey('d'))} and ${keyName(slotKey('f'))}). Choose them in Talents, under Mastery.`;
        hud.feedText(`The ${ev.name} is mastered`);
        setTimeout(() => hud.rare(`The ${ev.name} is mastered`, text), 6000);
        break;
      }
      case 'wayTowns': // (1.92) asked to travel to somewhere that is not a town
        hud.hint(`${ev.name} is reached on foot: the Waygate and the waystones go to towns.${ev.known ? ` ${ev.town} is its region's town.` : ` Find ${ev.town}, its region's town, and they will take you there.`}`, 7);
        break;
      case 'northOpen': // (1.89) The Unmade's first fall: what lies past it is open (it opened World Tier II)
        later(4000, () => hud.rare('The way past The Unmade is open', 'Harder places lie beyond the road now, and Breaches begin to tear there.'));
        break;
      case 'tierUnlocked':
        if (ev.tier === NIGHTMARE_TIER || ev.numeral === 'VI') hud.rare('Nightmare unlocked', 'The Unmade and The Quiet have both fallen · choose it at the Waygate in any town'); // (1.89) the only thing left to unlock here
        sfx.levelUp();
        break;
      case 'tierSet':
        hud.feedText(ev.tier === NIGHTMARE_TIER || ev.numeral === 'VI' ? 'Nightmare' : 'The standard world'); // (1.13.8) no sound of its own: the click already made one (online the server's echo made a second, later)
        break;
      case 'riftStart':
        hud.banner(`Echo Rift · Tier ${ev.tier}`, `An echo of ${ev.name}. Clear enough of it to call the guardian`);
        sfx.wave(false);
        tune();
        break;
      case 'riftGuardian':
        hud.banner(`${ev.name} answers`, 'The rift guardian has come');
        sfx.wave(true);
        tune();
        break;
      case 'riftLate':
        hud.banner('Out of time', 'You can still finish the rift, but the next tier will not open');
        sfx.denied();
        break;
      case 'riftDone': {
        const clock = `${Math.floor(ev.secs / 60)}:${String(ev.secs % 60).padStart(2, '0')}`;
        const record = ev.won && !net && recordRift(ev.cls, ev.spec, ev.tier, ev.secs);
        hud.banner(ev.won ? `Rift tier ${ev.tier} cleared` : 'Rift finished', ev.won ? `${clock}${ev.opened ? ` · tier ${ev.opened} opened` : ''} · your shard back${record ? ' · a new record in the Hall of Echoes' : ''}` : 'Too late for the next tier this time');
        if (ev.won) sfx.levelUp();
        tune();
        persist();
        showRiftHome(ev.won);
        break;
      }
      case 'riftEnd':
        hud.feedText('You left the rift.');
        break;
      case 'autoScrapNew': {
        // (0.75.3) gear auto-scrapped as it came: added up, one quiet line a moment; (1.4.1) a dry little clink
        if (!ev.ally) sfx.scrapSoft();
        const A = (autoScrapSum = autoScrapSum || { n: 0, scrap: 0, dust: 0, t: null });
        A.n++;
        A.scrap += ev.scrap;
        A.dust += ev.dust;
        if (!A.t) A.t = setTimeout(() => {
          hud.feedText(`Auto-scrapped ${A.n} piece${A.n > 1 ? 's' : ''}: +${A.scrap.toLocaleString()} scrap${A.dust ? `, +${A.dust} Wishdust` : ''}`);
          if (mode === 'gear') refreshMenus();
          autoScrapSum = null;
        }, 1500);
        break;
      }
      case 'itemLocked':
        // (0.75.2); (0.75.3) shown over the gear screen as well, where it is done, not only behind it
        hud.feedText(`${ev.name} ${ev.locked ? 'locked: nothing can use it up now' : 'unlocked'}`);
        gearToast(`<b>${esc(ev.name)}</b> ${ev.locked ? 'locked: nothing can scrap, feed, trade or drop it now' : 'unlocked'}`, ev.locked ? '#ffd24a' : '#9aa3b5');
        sfx.upgrade();
        break;
      case 'itemIsLocked':
        hud.feedText(`${ev.name} is locked. Unlock it first (Alt+click, or Lock items).`);
        gearToast(`<b>${esc(ev.name)}</b> is locked, so it was kept. Unlock it first (Alt+click, or Lock items).`, '#ffd24a');
        sfx.denied();
        break;
      case 'giftBound':
        hud.feedText(`${ev.name} was a gift: it stays with you.`);
        sfx.denied();
        break;
      case 'weeklyReward':
        hud.banner('The Weekly Echo', `${ev.weeks ? `For taking part${ev.weeks > 1 ? ` (${ev.weeks} weeks)` : ''}: +${ev.fragments} Immortal Fragments, +${ev.dust} Wishdust, +${ev.tickets} starglass shards` : ''}${ev.champion ? `${ev.weeks ? '. ' : ''}A Champion: the Echo Champion glow is yours` : ''}`);
        sfx.levelUp();
        break;
      case 'ringGain':
        if (ev.boss) showRingBank(ev);
        break;
      case 'ringDrop': {
        // (0.65) every wave pays as it falls
        const r = { kind: ev.kind, slot: ev.slot };
        hud.feedText(`Wave ${ev.wave}: +${ringText(r, ev.n)}${ev.immortals ? `, ${ev.immortals} of them Immortal` : ''}${ev.scrapped ? ` (${ev.scrapped} scrapped for want of room)` : ''}.`);
        if (ev.immortals) hud.rare('An Immortal from the Ring', `${ev.immortals} Immortal ${r.slot === 'chest' ? 'armor' : r.slot}${ev.immortals > 1 ? 's' : ''}`, 'immortal');
        sfx.pickup(ev.immortals ? 6 : 3);
        break;
      }
      case 'ringDeep': {
        // (0.66) the deep waves ask for Ember, then Animus
        const p = world.player;
        const myE = world.ember ? Math.round(world.ember(p)) : 0;
        if (ev.animus) hud.banner(`Wave ${ev.n}: the Granted come`, `Echoes now carry Ember ${ev.ember} (you have ${myE}) and ask for ${Math.round(ev.animus * 100)}% Animus (you have ${Math.round((p.animus || 0) * 100)}%). Short of either, they hit harder and you hit softer; short of Animus, their Dominions are nearly impossible.`);
        else hud.banner(`Wave ${ev.n}: Ember ${ev.ember}`, `From here the echoes carry Ember, as in the Deep (you have ${myE}). It rises every wave: give gear up at rebirth for more.`);
        break;
      }
      case 'ringCatchUp':
        hud.banner(`${ev.picks} augment${ev.picks === 1 ? '' : 's'} to choose`, `Starting at wave ${ev.from} costs you nothing: pick what waves 1 to ${ev.from - 1} would have offered.`);
        break;
      case 'ringPaid': {
        const r = { kind: ev.kind, slot: ev.slot };
        const got = ev.n ? ringText(r, ev.n) : 'nothing yet';
        hud.feedText(`In all, the Ring gave you ${got}${ev.immortals ? ` (the last ${ev.immortals} Immortal)` : ''}${ev.scrapped ? ` (${ev.scrapped} scrapped for want of room)` : ''}.`);
        if (ev.immortals) hud.rare('An Immortal from the Ring', `${ev.immortals} Immortal ${r.slot === 'chest' ? 'armor' : r.slot}${ev.immortals > 1 ? 's' : ''}`, 'immortal');
        lastRingPaid = { got, wave: ev.wave };
        break;
      }
      case 'lootSwept':
        hud.feedText(`The rift's spoils came with you: ${ev.got} piece${ev.got === 1 ? '' : 's'}${ev.scrapped ? `, and ${ev.scrapped} scrapped for want of room` : ''}.`);
        break;
      case 'riftNoShard':
        hud.feedText('A rift costs a starglass shard. The things on the road carry them.');
        sfx.denied();
        break;
      case 'riftLocked':
        hud.feedText('Rifts open once you have beaten The Warden out in the world.');
        sfx.denied();
        break;
      case 'reborn': {
        if (net && net.online) {
          // (0.57) an online character's new life is kept by the server
          sfx.levelUp();
          hud.banner('Reborn', 'Your online character wakes in Haven, a new life.');
          break;
        }
        // Rebirth (0.43): keep a backup, store the new life, and wake in Haven.
        backupNow('before a rebirth');
        account.rebirths = (account.rebirths || 0) + 1;
        if (world.player.keep) account.keep = world.player.keep; // (0.80) the keep is the account's: it waits for the new life
        storeAccount(account);
        save = Object.assign(ev.save, { acctRebirths: account.rebirths });
        storeSave(save, (world.player && world.player.charKey) || world.cls);
        if (!(net && net.server)) startExplore(true); // (0.55.2) on the server, the server wakes the new life in Haven
        sfx.levelUp();
        if (ev.ng) hud.rare(`You took her place · New Game+ ${ev.ng}`, `The wish begins again, stronger. At the top of the mountain, the Unmade wears your face. +${ev.marks} Starmarks.`);
        else hud.rare(`Reborn · ${ev.n}`, `+${ev.marks} Starmarks${ev.essence ? `, +${ev.essence} Echo Essence` : ''}${ev.ember ? `, +${ev.ember} Ember` : ''}${ev.heirloom ? `. ${ev.heirloom} came with you` : ''}. Spend Starmarks in Skills (L), Essence on the gear screen.`);
        hintOnce('reborn', `You are reborn. ${ev.marks} Starmarks are yours to spend on perks in Skills (L)${ev.glow ? ', and new weapon glows are on the gear screen' : ''}.`, 12);
        break;
      }
      case 'perkBought':
        sfx.ui();
        talentBadge();
        break;
      case 'stickerUnlocked':
        // (1.9) a boss beaten on Nightmare: its sticker
        hud.rare('Sticker earned', `${ev.name}: ${ev.why || `for beating ${ev.boss} on Nightmare`}. Press X to use it.`, 'earned');
        sfx.levelUp();
        break;
      case 'nightmare':
        hud.hint(ev.on ? 'Nightmare bosses ON: the next boss you meet is far tougher. Travel to a boss to face it.' : 'Nightmare bosses off.', 5);
        break;
      case 'limitReady':
        if (!ev.ally) {
          hud.flashSlot('limit');
          hintOnce('limit', 'Dimension Step is ready: press V. Time stops, and you step from foe to foe, as far as the chain reaches.', 8);
        }
        break;
      case 'limitStart':
        if (!ev.quick) sfx.wave(true);
        break;
      case 'limitEnd':
        sfx.impact();
        hud.screenFlash(ev.quick ? 0.15 : 0.6); // (1.9.47) the surge: lighter, it comes every second
        break;
      case 'surgeEmpty': // (1.21.3)
        if ((ev.hero ?? 0) === (net ? net.pid : 0)) hud.hint(`The surge is ${ev.fill || 0}% full: your damage fills it (one foe's whole health of it).`, 2.5);
        break;
      case 'surgeReady':
        if ((ev.hero ?? 0) === (net ? net.pid : 0)) sfx.heal && sfx.heal(true);
        break;
      case 'limitEmpty':
        hud.hint(ev.surge ? `The surge reaches ${ev.reach || 14} m: get closer to the Unbound, then hold V.` : 'Dimension Step: nothing close enough to step to.', 3);
        break;
      case 'apPoints': // (level 200) AP to place (Auto-assign is off)
        if (!ev.ally) { talentBadge(); hintOnce('ap', 'You have AP to place: open Skills (L) and put it into your stats, or turn on Auto-assign.', 8); }
        break;
      case 'apRefit': // (2.19.0) a hero from before Auto Assign changed (sim/apstats.js convertAp)
        if (!ev.ally) {
          sfx.upgrade();
          hud.banner('Ability Points', ev.how === 'corsair' ? 'A Corsair\'s stats are LUK and DEX now: your points moved to LUK' : ev.how === 'auto' ? 'Auto Assign puts every point in your main stat now: yours moved over' : 'Auto Assign puts every point in your main stat now');
          hud.feedText(`Ability Points: ${ev.how === 'hand' ? 'your points are as you placed them. ' : ''}An AP Reset Scroll is in your pouch (Skills, Character: Reset AP) if you want to place them again.`);
          if (mode === 'talents') renderTalents();
        }
        break;
      case 'apPlaced': case 'apReset': case 'apShort':
        if (ev.type === 'apShort' && !ev.ally) hud.hint(`An AP reset costs ${ev.cost.toLocaleString()} gold.`, 4);
        if (ev.type === 'apReset' && !ev.ally) { sfx.upgrade(); hud.banner('AP reset', `${ev.free.toLocaleString()} AP to place again${ev.scroll ? ' (a scroll used)' : ''}`); }
        talentBadge();
        if (mode === 'talents') renderTalents();
        break;
      case 'hyperPoints': // (level 200) a level past 100: Hyper Stat points
        if (!ev.ally) { talentBadge(); hintOnce('hyper', 'Past level 100 every level gives Hyper Stat points: spend them in Skills (L). Each level of a stat costs more than the last.', 8); }
        break;
      case 'hyperSpent': case 'hyperReset': case 'hyperShort': case 'hyperFull':
        if (ev.type === 'hyperShort' && !ev.ally) hud.hint(ev.gold ? `A reset costs ${ev.gold.toLocaleString()} gold.` : `Not enough points: that level costs ${ev.need}, you have ${ev.have}.`, 4);
        if (ev.type === 'hyperReset' && !ev.ally) { sfx.upgrade(); hud.banner('Hyper Stats reset', `${ev.free.toLocaleString()} points to spend again`); }
        talentBadge();
        if (mode === 'talents') renderTalents();
        break;
      case 'parryRiposte': // (1.78) the parry answered
        if (!ev.ally) sfx.hit(true);
        break;
      case 'momentum': break; // (1.78) shown beside the parry key (hud) and over you (render)
      case 'techPoint': // (1.78) a Nightmare rank cleared for the first time
        hud.rare(`Technique point: rank ${ev.rank} cleared`, `${ev.points} point${ev.points === 1 ? '' : 's'}: take a Technique in the Skills window (L).`);
        sfx.levelUp();
        break;
      case 'techPicked': hud.feedText(`Technique: ${ev.name}`); if (mode === 'talents') renderTalents(); break;
      case 'techNo': hud.feedText(ev.why || 'Not now.'); break;
      case 'codexFound': {
        // (1.77) a hidden pair found
        hud.rare(`Chain Codex: ${ev.name}`, `${ev.text} (${ev.n} of ${ev.of} for this subclass)`);
        sfx.levelUp();
        break;
      }
      case 'awakened': {
        // (1.76) a skill awakens
        hud.rare(`Awakened: ${ev.name}`, `${ev.skill}: ${ev.text}`);
        sfx.levelUp();
        if (hud.flashSlot) hud.flashSlot(ev.slot);
        break;
      }
      case 'jobAdvanced': { // (1.91) the First Job: four skills at once
        // (2.6.3) two cases had this name, and only the first ever ran: the Job Advancement at 200 (it carries no skills)
        // threw here (ev.skills.join) and never had its own banner. It has now (below, in this case).
        if (!ev.n) {
          { const cp0 = hud.cpShown; later(900, () => jobCard('5th Job · Job Advancement', ev.name, 'Your key skills are remade, and a skill of the 5th Job is yours.', 'j5', cp0)); } // (2.6.3)
          hud.rare(`Job Advancement: ${ev.name}`, 'Your key skills are remade. See them in Skills (L).');
          hud.screenFlash(0.5);
          sfx.levelUp();
          talentBadge();
          if (mode === 'talk') renderTalk();
          persist();
          break;
        }
        const C = CLASSES[ev.cls] ? CLASSES[ev.cls].name : 'your class';
        { const cp0 = hud.cpShown, slots = ev.slots.slice(); later(900, () => jobCard('1st Job', C, 'Your class is yours now: four new skills, all at once, and a skill page to grow them.', 'j1', cp0, slots)); } // (2.6.3) the card says it (the banner, the same words, went)
        hud.screenFlash(0.5);
        sfx.levelUp();
        if (hud.flashSlot) for (const k of ev.slots) hud.flashSlot(k);
        persist();
        break;
      }
      case 'trialPassed': { // (1.98) the Second or Third Job's trial
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        if (ev.n === 2) { hud.rare('Second Job · the trial is passed', 'Your instructor will show you the three paths. Choose one, and its skills are yours at once.'); later(600, () => { if (talkTo && NPCS[talkTo] && NPCS[talkTo].masterCls) renderTalk(); }); }
        else if (!nextEnlighten(p)) { /* X and C came with it: their own banners say so */ }
        else hud.rare('Third Job · the trial is passed', enlightWhy(p, enlightOf(p) + 1));
        sfx.questDone && sfx.questDone();
        talentBadge();
        if (world.mode === 'explore') persist();
        break;
      }
      case 'enlightened': {
        // (1.75) an Enlightenment earned: its words, and the place it opened lit
        hud.rare(`${ev.n === 1 ? 'Third Job · ' : ''}${ev.name}`, ev.skill ? `${ev.skill} is yours, on ${ev.key}. It stays yours through rebirth.` : `The place on ${ev.key} is open: choose a subclass to fill it.`);
        hud.screenFlash(0.4);
        sfx.levelUp();
        if (hud.flashSlot) hud.flashSlot(ev.n === 1 ? 'en1' : 'en2');
        break;
      }
      case 'shieldBreak':
        hud.float(renderer, ev.x, 2.6, ev.z, 'Shield broken', 'word');
        sfx.shatter();
        break;
      case 'trade': {
        const why = { declined: `${ev.with} said no to the trade.`, cancelled: 'The trade was called off.', changed: 'Something on offer changed hands, so the trade was called off.', full: 'A bag was too full for the swap, so the trade was called off.', gone: `${ev.with} left, so the trade was called off.` };
        const redraw = () => {
          if (mode !== 'gear') return;
          inventory.render(world);
          renderTrade();
        };
        if (ev.state === 'asked') {
          trade = null;
          if (ev.asker) hud.feedText(`Asked ${ev.with} to trade…`);
          else {
            $('trade-ask-text').textContent = `${ev.with} wants to trade`;
            $('trade-ask').classList.remove('hidden');
            sfx.ui();
          }
        } else if (ev.state === 'open') {
          const first = !trade;
          trade = ev;
          $('trade-ask').classList.add('hidden');
          if (first && mode === 'play') setMode('gear'); // open the drawer when the trade starts, not on every change
          else redraw();
          if (!first && mode !== 'gear') hud.feedText(`${ev.with} changed the trade · open your Inventory (Tab) to see it`);
        } else if (ev.state === 'closed') {
          trade = null;
          $('trade-ask').classList.add('hidden');
          hud.feedText(why[ev.reason] || 'The trade was called off.');
          redraw();
        } else if (ev.state === 'done') {
          trade = null;
          sfx.upgrade();
          const parts = [ev.got.length ? `got ${ev.got.join(', ')}` : '', ev.gave.length ? `gave ${ev.gave.join(', ')}` : '', ev.gold ? `${ev.gold > 0 ? 'got' : 'paid'} ${Math.abs(ev.gold).toLocaleString()} gold` : ''].filter(Boolean);
          hud.banner('Traded', `With ${ev.with}${parts.length ? ': ' + parts.join(' · ') : ''}`);
          redraw();
        }
        break;
      }
      case 'tradeBusy':
        hud.feedText(`${ev.name} is already in a trade.`);
        sfx.denied();
        break;
      case 'itemDropped':
        hud.float(renderer, ev.x, 2.2, ev.z, ev.name, 'word');
        if (ev.hero !== (net ? net.pid : world.cur.pid)) hud.feedText(`${ev.by} dropped ${ev.name} for the party`);
        break;
      case 'chestOpen': {
        const name = { wooden: 'Chest', gilded: 'Gilded chest', radiant: 'Radiant chest' }[ev.tier] || 'Chest';
        hud.float(renderer, ev.x, 2.6, ev.z, name, ev.tier === 'radiant' ? 'word perfect' : 'word');
        sfx.pickup(ev.tier === 'radiant' ? 6 : ev.tier === 'gilded' ? 4 : 2);
        if (ev.tier === 'radiant') hud.screenFlash(0.35);
        if (ev.gold) hud.feedText(`${name}: ${ev.gold.toLocaleString()} gold${ev.tickets ? `, ${ev.tickets} starglass shard${ev.tickets > 1 ? 's' : ''}` : ''}${ev.frags ? `, ${ev.frags} Immortal Fragments` : ''}${ev.tier !== 'wooden' ? ', potions refilled' : ''}`);
        if (ev.tier === 'radiant') hud.rare('Radiant chest', ev.best >= 6 ? 'An Immortal!' : `${ev.frags || 0} Immortal Fragments inside`, ev.best >= 6 ? 'immortal' : 'chest');
        if (world.mode === 'explore') persist();
        break;
      }
      case 'bossFall':
        hud.banner(`${ev.name} falls`, ev.first ? 'First victory: a guaranteed prize, and 2 skill shards' : 'It will rise again in two minutes');
        hud.feedText(`${ev.name}: ${ev.gold.toLocaleString()} gold, ${ev.keys} Warden key${ev.keys === 1 ? '' : 's'}, ${ev.items} piece${ev.items === 1 ? '' : 's'} of gear`);
        if (ev.falloff < 100) hud.feedText(`You have outgrown ${ev.name}: it pays ${ev.falloff}% (10% less for every level you are above it).`);
        hud.screenFlash(0.6);
        persist();
        break;
      case 'quest':
        { // (2.14.11) a Boss Hall boss's road walked: the Hall says so, once, as a door opening
          const hid = ev.what === 'claimed' && QUESTS[ev.id] && QUESTS[ev.id].hallPre;
          if (hid && HALL_PRE[hid] && ev.id === HALL_PRE[hid].quests[HALL_PRE[hid].quests.length - 1].id) later(1400, () => { sfx.rankUp(); hud.banner(`${HALL_PRE[hid].boss} awaits`, 'The road is walked. The Boss Hall (from any town) takes you to the fight: Normal first, Hard once you have won.'); });
        }
        // (1.9.48) every step a quest takes, near the top of the screen (no need to open the journal)
        if (ev.what === 'progress' || ev.what === 'ready') hud.progress('q:' + ev.id, ev.name, ev.n, ev.need, ev.what === 'ready');
        if (ev.what === 'progress') sfx.questTick(); // (the ready chime plays below)
        if (ev.what === 'accepted' && QUEST_TEACHES[ev.id]) later(500, () => teach(QUEST_TEACHES[ev.id])); // (2.4) a system's own quest: its guide
        if (ev.what === 'accepted') {
          hud.feedText(`Quest accepted: ${ev.name}${ev.pre ? ` (${ev.pre} already done from before${ev.state === 'ready' ? ': ready to hand in' : ''})` : ''}`);
          // (1.7) once the talk panel has closed; (1.11.5) a boss's own scene waits until you are in its room
          if (!AT_BOSS.has(ev.id) || bossHere(ev.id)) later(700, () => playMoment(`${ev.id}:start`));
        } else if (ev.what === 'ready') {
          const giverMap = QUESTS[ev.id] && NPCS[QUESTS[ev.id].giver] && NPCS[QUESTS[ev.id].giver].map; // (1.7) Chapter 2's people are in Sunmere
          const done = () => { sfx.questReady(); hud.banner(ev.name, `Done. Return to ${ev.giver} in ${giverMap && MAPS[giverMap] ? MAPS[giverMap].name : 'Haven'}`); }; // (1.4.1)
          const key = `${ev.id}:ready`;
          if (MOMENTS[key] && !momentsSeen.has(key) && readyHere(ev.id)) {
            // (1.13.8) a scene first (after a boss: once its fall has been seen), and only when it has played out, "Done":
            // the banner and chime straight away read as "it's over" and the scene after Vesper went unseen
            later(1800, () => playMoment(key, done));
          } else done(); // (14 Dec) any other quest's scene waits for its hand-in (talking to its giver: readyScene)
        } else if (ev.what === 'claimed') {
          sfx.questDone(); // (1.4.1) warm and low, not the old high ding
          talkNote = QUESTS[ev.id].done;
          hud.feedText(`Quest complete: ${ev.name}` + (ev.item ? ` · received ${itemName(ev.item)}` : ''));
        }
        persist();
        break;
      case 'rebirthOwed': // (1.81) a hero reborn before the rules changed: what the new ones owe its first two lives
        sfx.levelUp();
        hud.rare('The star remembers more', `Rebirth gives far more now: two lives fill every perk. ${ev.marks ? `+${ev.marks} Starmarks to spend (Talents, L)` : ''}${ev.marks && ev.ember ? ' and ' : ''}${ev.ember ? `+${ev.ember} Ember` : ''}.`);
        persist();
        break;
      case 'kinStance': { // (1.82) the Wishkin's stance
        const S = { heal: 'Heal: it mends whoever near you is hurt most', attack: 'Attack: it strikes your target', guard: 'Guard: it draws the foes near it and takes their blows' };
        hud.feedText(ev.stance ? `${bondName()} · ${S[ev.stance]}` : `${bondName()} rests`);
        sfx.ui();
        // (1.84) and on the Wishkin itself: its new stance's name over it, in the role's colour, and a burst of that light
        const pv = renderer.petViews && renderer.petViews.get('me');
        if (pv && pv.pet && pv.pet.group) {
          const P = pv.pet.group.position, St = ev.stance && KIN_STANCES[ev.stance];
          hud.float(renderer, P.x, P.y + 1.1, P.z, St ? St.name : 'Resting', `word kst kst-${ev.stance || 'off'}`);
          if (St) renderer.burst(P.x, P.y, P.z, { count: 22, color: St.color, speed: 3.4, up: 2.2, size: 0.8, life: 0.55, gravity: 1.5 });
        }
        break;
      }
      case 'kinLevel':
        sfx.levelUp();
        hud.rare(`${bondName()} · level ${ev.lv}`, ev.tier ? `A new choice in each stance: the Wishkin tab (Inventory).` : 'Your Wishkin grows stronger.');
        break;
      case 'kinDrop':
        sfx.pickup(3);
        hud.feedText(ev.full ? `${bondName()} found ${ev.item.name}, but its bag is full (the Wishkin tab).` : `${bondName()} found ${ev.item.name} (the Wishkin tab).`);
        break;
      case 'kinNo': hud.feedText(ev.why || 'Not now.'); break;
      case 'kinPicked': hud.feedText(`${bondName()}: ${ev.name}`); break;
      case 'kinGearOn': hud.feedText(`${bondName()} wears ${ev.name}`); break;
      case 'kinLetGo': hud.feedText(`Let go: ${ev.name} (+${ev.dust} Wishdust)`); break;
      case 'kinAct': break; // (drawn by the renderer)
      case 'questTwist': { // (1.80) a quest's twist: the leader or thief turns up, gets away, or a step of it is done
        const q = QUESTS[ev.id];
        if (ev.what === 'leader' && ev.trial) { // (1.98) a job trial's foe
          sfx.pickup(4);
          hud.rare(ev.name, `Your trial has come${ev.affix && AFFIXES[ev.affix] ? `. ${AFFIXES[ev.affix].name}: ${AFFIXES[ev.affix].desc}` : '.'}`, 'rare');
          hud.float(renderer, ev.x, 3, ev.z, ev.name, 'word perfect');
        } else if (ev.what === 'leader') {
          sfx.pickup(4);
          hud.feedText(`${ev.name} has come for you (${ev.quest}).`);
          hud.float(renderer, ev.x, 3, ev.z, ev.name, 'word perfect');
        } else if (ev.what === 'thief') {
          sfx.pickup(3);
          hud.feedText(`${ev.name} is here (the gold dot on the minimap). Catch it before it gets away.`);
          // (1.85) say plainly what a thief is, the first time one comes: it runs because it is a thief, not a fault
          hintOnce('qthief', `${ev.name} is a thief: it runs when you come near and gets away if you are too slow (the ring under it is its time). Take half its health and it is cornered: it turns and fights for what it took.`, 10);
        } else if (ev.what === 'escaped') {
          hud.feedText(`${ev.name} got away. It will be back.`);
        } else if (q && q.twist && (ev.what === 'progress' || ev.what === 'done')) {
          const word = { parry: 'Parried', riposte: 'Ripostes', many: 'Caught together', streak: 'In a row', leader: q.twist.name, thief: q.twist.name }[q.twist.kind];
          hud.progress('qt:' + ev.id, `${q.name} · ${word}`, ev.n, ev.need, ev.what === 'done');
          if (!ev.ready) sfx.questTick();
        }
        break;
      }
      case 'lore':
        hud.feedText(`A glimmer remembers: "${ev.title}" (${ev.found} of ${SIGN_IDS.length})`);
        if (!account.signs.includes(ev.id)) {
          account.signs.push(ev.id); // (0.56.4) read once, for every class and every life
          saveBook();
        }
        break;
      case 'spec':
        sfx.pickup(5);
        hud.rare(ev.name, ev.changed ? `Job changed from ${ev.from}: your skills learnt again on the new path` : 'Subclass chosen');
        if (!ev.changed) { const cp0 = hud.cpShown; later(900, () => jobCard('2nd Job', ev.name, 'Your path is chosen: its own skills, and your class\'s remade to suit it.', 'j2', cp0)); } // (2.6.3)
        if (mode === 'talents') setTimeout(() => mode === 'talents' && renderTalents(), 0); // (1.16.5) its talents and points at once
        later(400, () => jobUpgradeNews()); // (2.12.3) a subclass (the 2nd Job) may bring job upgrades (2.14.0: this case was a second one, never reached)
        break;
      case 'talent':
        sfx.ui();
        break;
      case 'talentsAuto':
        sfx.ui();
        hud.feedText(`${ev.n} skill point${ev.n === 1 ? '' : 's'} spent${ev.remembered ? ', as you had them before' : ''}.`);
        break;
      case 'respec':
        hud.feedText('Talents reset. Choose a path again.');
        if (mode === 'talents') setTimeout(() => mode === 'talents' && renderTalents(), 0); // (1.16.5) the page follows at once
        break;
      case 'bossReward':
        hud.feedText('Warden key and a skill shard earned');
        break;
      // (2.16.0) Bossing 2.0 (sim/bossing.js)
      case 'bossBreak': {
        const be = world.enemyById(ev.id);
        if (be) hud.float(renderer, be.x, (be.def.height || 3) + 1.6, be.z, ev.n > 1 ? `Broken ×${ev.n}!` : 'Broken!', 'word perfect');
        hud.screenFlash(0.35);
        sfx.stagger(); sfx.impact();
        if (ev.n === 1 && !(settings.tipsSeen || []).includes('bossBreak')) { hud.hint('Broken! For a few seconds it is down and takes 30% more. Spend your strongest skills now.', 6); (settings.tipsSeen = settings.tipsSeen || []).push('bossBreak'); storeSettings(settings); }
        break;
      }
      case 'mechStart':
        hud.banner(ev.name, ev.kind === 'channel' ? 'It gathers itself: hurt it before it finishes' : ev.kind === 'haven' ? 'Get into the circle of light' : 'Break its wards: it takes far less while one stands');
        sfx.wave(true);
        break;
      case 'mechEnd':
        if (ev.ok) { if (ev.kind === 'haven') sfx.parry(true); else sfx.impact(); hud.feedText(ev.kind === 'haven' ? `${ev.name}: it passed over you.` : `${ev.name}: broken through!`); }
        else { sfx.slam(); hud.screenFlash(0.6); hud.feedText(ev.kind === 'haven' ? `${ev.name}: caught outside the light.` : `${ev.name}: it landed.`); }
        break;
      case 'bossSay':
        hud.bossSay(ev.name, ev.text, 4.5);
        break;
      case 'bossPhase2':
        if (ev.skipped > 0) { hud.phaseSkipped(ev.id, ev.phase - ev.skipped, ev.phase); hud.banner('Phase skipped!', `${ev.name} never got to change`); hud.screenFlash(0.4); }
        else hud.banner(`${ev.name}: the second phase`, 'It hits harder now');
        sfx.wave(true);
        break;
      case 'kindled': // (2.16.8) a Burning hero's Kindled gear (sim/kindled.js)
        if (ev.first) {
          hud.banner('Kindled gear', 'The Burning lends you a set that keeps up with your level');
          if (CONFIG.SYSTEM_TUTORIALS && lessonsOn && !tutSeenSet().has('kindled')) later(1500, () => { if (mode === 'play') teach('kindled'); });
        } else if (ev.warn) hud.feedText(`Your Kindled gear fades at level ${ev.warn}: wear what you have found by then`);
        else hud.feedText('Your Kindled gear grows with you');
        break;
      case 'kindledFade':
        hud.banner('The Burning is over', 'Your Kindled gear has faded: the best of your bag is on in its place');
        break;
      case 'bossShift': // (2.16.8) under 20% of its bar: it stops to change
        hud.feedText(`${ev.name} is changing: hit it hard now`);
        sfx.cast('r');
        break;
      case 'bossLife':
        hud.feedText(ev.left > 0 ? `Knocked out: ${ev.left} of ${ev.of} lives left. Up again in a moment.` : 'No lives left: the try is over.');
        if (ev.recap) hud.koRecap(ev.recap); // (2.16.0) what knocked you out, and how to read it next time
        break;
      case 'bossRise':
        sfx.heal();
        hud.float(renderer, ev.x, 3.2, ev.z, ev.left === 1 ? 'Last life!' : `${ev.left} lives left`, 'word warn');
        break;
      // (2.16.0) the Echo Gauntlet (sim/gauntlet.js)
      case 'gStart':
        if (ev.world) hud.banner('World Boss', `${ev.floors[0]}, the Great Echo, stands up in ${ev.secs} seconds`); // (2.20.0)
        else hud.banner(`The Echo Gauntlet: week ${ev.week}`, `${ev.mods.join(' · ')} · first: ${ev.floors[0]}`);
        sfx.wave(true);
        break;
      case 'gFloor':
        if (ev.world) hud.banner(`${ev.name}, the Great Echo`, `Break as many bars as you can in ${Math.floor(ev.secs / 60)}:${String(ev.secs % 60).padStart(2, '0')}. It does not fall in one strike.`); // (2.20.0)
        else hud.banner(`Floor ${ev.n} of ${ev.of}: ${ev.name}`, ev.mods.join(' · '));
        sfx.wave(true);
        break;
      case 'gOffer':
        showBoons(ev);
        break;
      case 'gBoon':
        $('g-boons').classList.add('hidden');
        hud.feedText(`Boon: ${ev.name}.`);
        sfx.ui();
        break;
      case 'gEnd': {
        $('g-boons').classList.add('hidden');
        hud.gauntletResult(ev); // (2.16.0) the end card
        if (ev.won) sfx.levelUp(); else sfx.coins();
        break;
      }
      case 'wbEnd': { // (2.20.0) a strike at the World Boss is over
        const tierName = ['', 'first', 'second', 'third'][ev.tier] || '';
        hud.banner(`World Boss: +${ev.pts.toLocaleString('en-US')} points`, `${ev.bars.toFixed(1)} bars broken${ev.best ? ' · your best strike this week' : ''} · ${ev.total.toLocaleString('en-US')} this week${ev.opened ? ` · your ${tierName} chest is open` : ev.next ? ` · next chest at ${ev.next.toLocaleString('en-US')}` : ''}`);
        hud.feedText(ev.left ? `${ev.left} strike${ev.left > 1 ? 's' : ''} left today. Chests are at the Echo Ring in Haven.` : 'No strikes left today. Chests are at the Echo Ring in Haven.');
        if (ev.opened) sfx.levelUp(); else sfx.coins();
        break;
      }
      case 'wbClaimed': {
        const parts = [ev.shards ? `${ev.shards} starglass shard${ev.shards > 1 ? 's' : ''}` : '', ev.prism ? `${ev.prism} Dull Prism${ev.prism > 1 ? 's' : ''}` : '', ev.glass ? `${ev.glass} ${ev.glassIs}` : ''].filter(Boolean);
        hud.banner(ev.what === 'felled' ? 'The World Boss has fallen' : 'World Boss chest', parts.join(' · '));
        sfx.levelUp();
        if (mode === 'talk' && $('talk-name').textContent === 'The Echo Gauntlet') renderGauntlet();
        break;
      }
      case 'gRefused':
        if (ev.why === 'strikes') { hud.hint(`All ${ev.n} of today's strikes at the World Boss are used. They come back tomorrow.`, 5); break; } // (2.20.0)
        hud.hint(ev.why === 'level' ? `The Gauntlet opens at level ${ev.level}.` : 'Enter the Gauntlet from Haven (the Echo Ring, on the west side).', 5);
        break;
      case 'bossResult':
        hud.bossResult(ev, (k) => (k === 'basic' ? 'Basic attacks' : k === 'over time' ? 'Over time' : (world.kit && world.kit[k] && world.kit[k].name) || k));
        if (ev.grade === 'S') sfx.levelUp(); else sfx.coins();
        if (CONFIG.SYSTEM_TUTORIALS && lessonsOn && !tutSeenSet().has('bossing')) later(1200, () => { if (mode === 'play') teach('bossing'); });
        break;
      case 'enrage':
        hud.banner('Enraged', `${world.enemies.find((e) => e.id === ev.id)?.def.name || 'The boss'} attacks faster`);
        break;
      case 'townPeople':
        // (1.31.5) someone has come to Haven while you stand in it (your instructor, at level 10): draw them
        renderer.setMap(world.map);
        break;
      case 'npcGone':
        // (0.47) Tomas lies down, or walks on ((0.58.1) on the server this game's own copy lets him go too)
        world.map.obstacles = world.obstacles = world.obstacles.filter((o) => o.id !== ev.id);
        renderer.setMap(world.map);
        hud.banner(ev.choice === 'rest' ? 'He lies down' : 'He keeps walking', ev.choice === 'rest' ? 'You have the red scarf. Take it to Pip.' : 'Tell Pip.');
        break;
      case 'delveRoom':
        hud.banner(`${ev.name} · room ${ev.n} of ${ev.of}`, ev.line);
        sfx.wave(ev.n === ev.of);
        break;
      case 'delveClear':
        hud.hint('The room falls quiet. The way down opens...', 3);
        break;
      case 'delveDone':
        hud.banner(`The Throne Room is still · tier ${TIERS[ev.tier].numeral}`, ev.first ? 'A radiant chest, a Remnant Sigil and an Unwishing Glass. The stair goes back up to the city.' : 'A radiant chest by the empty throne. The stair goes back up to the city.');
        sfx.levelUp();
        break;
      case 'ending':
        sfx.levelUp();
        hud.screenFlash(0.9);
        if (ev.kind === 'primordial') {
          // Act III's end (0.54): you carry Ending now; the fever is over, and your name holds still
          hud.banner('Enough', 'It is over, for good. Your name holds still. The Deep stays open.');
          break;
        }
        rollCredits(ev.first); // the Unwish (0.45)
        break;
      case 'bossLine': {
        // a boss speaks (0.44): over its head, and in the hint line so it is not missed
        // (1.37) and under its health bar, large enough to read in a fight: its name and what it says (a boss that
        // does not speak is told instead: no name, no quotation marks)
        const be = world.enemyById(ev.id);
        if (be) hud.float(renderer, be.x, (be.def.height || 3) + 1.2, be.z, ev.text, 'word speech');
        hud.bossSay(ev.told ? null : ev.name, ev.text, ev.key === 'death' || ev.key === 'intro' ? 6.5 : 4.5, /^(phase|shift)\d/.test(ev.key)); // (2.16.8) a phase change's dialog
        if (ev.key === 'intro') sfx.wave(false);
        break;
      }
      case 'proclaim':
        hud.hint(`The Herald: "${HERALD_LINES[(ev.line - 1) % HERALD_LINES.length]}"`, 4);
        sfx.wave(false);
        break;
      case 'askerOffer':
        if (ev.to && !ev.to.includes(net ? net.pid : 0)) break; // (fallen when it asked)
        askerOffer(ev.time);
        hud.screenFlash(0.35);
        break;
      case 'askerGranted':
        if (!net || ev.pid === net.pid) {
          hideAsker();
          hud.feedText({ power: 'It gives you power, exactly as asked.', shield: 'It gives you safety, exactly as asked.', speed: 'It gives you speed, exactly as asked.' }[ev.pick]);
        }
        break;
      case 'askerRefused':
        if (!net || ev.pid === net.pid) {
          hideAsker();
          hud.feedText('You want nothing. It presses harder.');
        }
        break;
      case 'askerResume':
        hideAsker();
        break;
      case 'askerLast':
        hud.banner('The Asker grows', ev.grown ? `From everything that was wanted of it (${ev.grown})` : 'Nothing was wanted of it: it is only light now');
        break;
      case 'lacunaSurge':
        // (1.8.6) Vesper tears the rift open: the Unbound behind it, and your strength back through it
        hud.banner('The tear is open', 'Your strength comes back through it, all of it. So do they.');
        hud.screenFlash(0.9);
        sfx.wave(true);
        playMoment('l_vesper:surge', null, true); // (14 Dec) mid-fight: said, nothing held
        break;
      case 'bossPhase':
        if (ev.skipped > 0) hud.phaseSkipped(ev.id, ev.phase - ev.skipped, ev.phase); // (2.16.8) burst through while it changed
        hud.banner((ev.skipped > 0 ? 'Phase skipped! ' : '') + (ev.phase === 2 ? `${ev.name} unravels` : `${ev.name} collapses inward`), ev.phase === 2 ? 'Stars begin to fall: keep moving' : 'It drags you in before it bursts: dash away');
        hud.screenFlash(0.5);
        sfx.wave(true);
        break;
      case 'starfall':
        sfx.cast('r');
        break;
      case 'starImpact':
        sfx.impact();
        break;
      case 'doomCast': {
        // Doom (0.28): violet means nothing you wear or do will soften it; only moving does.
        const mine = (ev.hero ?? 0) === (net ? net.pid : 0);
        sfx.denied();
        if (!mine) break;
        hud.float(renderer, ev.x, 3, ev.z, ev.idle ? 'Doom · you stood idle' : 'Doom', 'word warn');
        if (ev.idle) hintOnce('doomIdle', `${ev.name || 'The boss'} noticed you standing idle. Bosses Doom anyone who stands near them without doing anything for a few seconds: move!`, 8);
        else hintOnce('doom', `Violet circle: Doom. It takes ${Math.round(ev.pct * 100)}% of your health whatever your armor, and cannot be parried or blocked. Walk out, or dash through it.`, 9);
        break;
      }
      // --- Exploration surprises (0.29) ---------------------------------------------
      case 'rareSpawn':
        // (2.14.27) as MapleStory's elite: a horn and a gold banner, not a click and a line in the feed (Settings can
        // send it back to the feed: "A Storied enemy appearing")
        sfx.storied();
        hud.rare(ev.name, `A Storied enemy roams ${ev.map}: a gold name, and a gold dot on your minimap.`, 'storied');
        hintOnce('rare', 'A Storied enemy: a gold name, tougher than any elite, and worth it: good gear, Wishdust for enchanting, and sometimes a set piece. Look for the gold dot on the minimap.', 9);
        break;
      case 'partyEchoes':
        // (0.61) the lore of sharing a map
        hintOnce('partyEchoes', 'Wishes answered together. Where more than one of you walks a road, its echoes wake sooner, enough for each of you to hold a stretch of it. But the great ones feel every wish raised against them, and grow to meet it: a boss gains health and steadiness for each hero beside you. Together you still bring it down faster than alone.', 14);
        break;
      case 'partyBoss':
        hud.feedText(`${ev.name} feels ${ev.n} wishes against it: ${Math.round(ev.hp * 100)}% health, and harder to stagger.`);
        hintOnce('partyEchoes', 'Wishes answered together. Where more than one of you walks a road, its echoes wake sooner, enough for each of you to hold a stretch of it. But the great ones feel every wish raised against them, and grow to meet it: a boss gains health and steadiness for each hero beside you. Together you still bring it down faster than alone.', 14);
        break;
      case 'farLevel': {
        // (0.61) the first time a longer word; after that, a reminder at most every 30 seconds, for 5
        const text = ev.gap < 0 ? `These enemies are well below your level: they pay little EXP. Enemies within ${LEVEL_BAND.full} levels of you pay ten times as much; head somewhere tougher.` : `These enemies are well above your level: they pay less EXP than ones within ${LEVEL_BAND.full} levels of you, and they hit much harder. Somewhere nearer your level suits you better for now.`;
        const now = performance.now();
        if (!hints.levelband) {
          hintOnce('levelband', text, 10);
          lastGapNote = now;
        } else if (now - lastGapNote >= 30000) {
          lastGapNote = now;
          hud.hint(ev.gap < 0 ? `Still ${-ev.gap} levels below you: little EXP here. Enemies within ${LEVEL_BAND.full} levels pay ten times as much.` : `${ev.gap} levels above you: less EXP than enemies within ${LEVEL_BAND.full} levels of you.`, 5);
        }
        break;
      }
      case 'keepsake':
        hud.rare(ev.name, 'A keepsake: its own slot, always your level, and it stays with you through rebirth', 'earned');
        break;
      case 'depthSet':
        if (ev.depth) hud.banner(`Depth ${ev.numeral} · ${ev.name}`, ev.ember < ev.need ? `Resonance ${ev.ember} of ${ev.need}. You are not ready. Go anyway, if you must.` : `Resonance ${ev.ember} of ${ev.need}. Every map out in the world is the Deep now.`);
        else hud.feedText('Back to the world above.');
        break;
      case 'depthOpened':
        hud.banner(`Depth ${ev.numeral} is open`, `${ev.name}: Resonance ${ev.need} needed (you have ${ev.ember}). Choose it at the Waygate.`);
        sfx.levelUp();
        break;
      case 'depthLocked':
        hud.feedText(`${ev.name} is not open to you yet (its level, and the story first).`);
        break;
      case 'kindling':
        hud.float(renderer, ev.x, 3, ev.z, `Kindling ${ev.n}/${ev.max}`, 'word perfect');
        sfx.pickup(5);
        break;
      case 'emberGift':
        sfx.levelUp();
        hud.feedText(`Your Resonance is ${ev.ember}.`); // (14 Dec) Ember is gone: Sigils give Resonance
        break;
      case 'emberShort':
        if (!ev.self || ev.self === world.player) hud.banner('It does not count', `Someone here met the Resonance ${ev.need} that ${ev.name} asks (you have ${ev.have}). Being carried down is not the same: beat it on your own terms to count it.`);
        break;
      case 'carryWarn': // (0.63) told early, before the fight, so nobody wastes a night on it
        if (ev.id == null || ev.id === world.player.id) hud.banner(`Depth ${ev.depth} will not count for you`, `You have Resonance ${ev.have} of the ${ev.need} it asks, and ${ev.by} has it. Beaten beside them, its Primordial gives you no quest. Come down on your own, or with others short of it too.`);
        break;
      case 'emberDefied': // (0.62) under-Embered, and it still counts
        if (!ev.self || ev.self === world.player) hud.banner('Beaten short of its Resonance', `${ev.name} counts: Resonance ${ev.have} of the ${ev.need} it asks. The Deep will remember that.`);
        break;
      // Mind-Locked and Dominion (0.64, the Granted)
      case 'mindLock':
        mindLockShow(ev.time, ev.short);
        sfx.slam();
        hud.screenFlash(ev.short ? 0.45 : 0.18);
        hintOnce('mindlock', 'Mind-Locked: you cannot move or act. Watch the ring: when it cracks, press parry to break free. Press too soon and it holds longer. Resonance (from your Sigils) shortens every lock.', 9);
        break;
      case 'lockCrack':
        mindLockCrack();
        break;
      case 'lockSlip':
        mindLockSlip();
        sfx.denied();
        break;
      case 'lockEnd':
        mindLockHide();
        if (ev.broken) {
          sfx.parry(true);
          hud.float(renderer, ev.x, 3.1, ev.z, 'Broke free', 'word perfect');
        }
        break;
      case 'dominion':
        hud.float(renderer, ev.x, 3.4, ev.z, ev.short ? 'Dominion' : 'Dominion', ev.short ? 'word crit' : 'word');
        if (ev.short) hud.screenFlash(0.6);
        hintOnce('dominion', 'Amber warnings are Dominions. With the Resonance a map asks, a perfect parry turns them. Short of it, only a near-frame-perfect one does, and a Dominion that lands takes nearly all your health.', 9);
        break;
      case 'willFirst': {
        const pc = (v) => `${Math.round(v * 100)}%`;
        hud.banner('The Will of the Granted', `You have ${resonance(world.player.sig)} Resonance; here they ask ${caelumNeed(ev.need)}. Every few seconds an amber ring finds you and strikes ${ev.strikes} times: perfectly parry each one (the moment it flashes white). While it is on you, nothing else can hurt you much. Those with the Resonance are never asked.`);
        break;
      }
      case 'willAgain':
        hud.float(renderer, ev.x, 3.2, ev.z, `${ev.n} of ${ev.of}: again!`, 'word perfect');
        break;
      case 'willPassed':
        hud.float(renderer, ev.x, 3.4, ev.z, 'Will defied', 'word perfect');
        sfx.parry(true);
        break;
      case 'dominionParried':
        hud.float(renderer, ev.x, 3.4, ev.z, ev.short ? 'Dominion defied!' : 'Dominion turned', 'word perfect');
        if (ev.short) hud.screenFlash(0.35);
        break;
      case 'animusShort': {
        const pc = (v) => `${Math.round(v * 100)}%`;
        hud.banner(`${ev.name} asks for ${caelumNeed(ev.need)} Resonance`, `You have ${resonance(world.player.sig)}. You may stay, but it will not be fair: its warnings flicker, its Dominions take nearly all your health and lock your mind, and only a near-frame-perfect parry turns them. The Sigil of Caelum's daily mission raises Resonance.`);
        break;
      }
      case 'sealed':
        hud.banner(`${ev.name} is sealed`, `${ev.by} took it for ${ev.time} seconds. Use something else.`);
        break;
      case 'eliteSpoils':
        hintOnce('elite', 'Elites are worth hunting: Wishdust every time, often an Immortal Fragment, a piece that leans Mythic, and once in a while the radiant chest they were guarding.', 9);
        // (0.49) an elite pays out where it falls
        hud.float(renderer, ev.x, 2.9, ev.z, ev.chest ? 'It was guarding a radiant chest!' : ev.frag ? '+1 Immortal Fragment' : `+${ev.dust} Wishdust`, 'word perfect');
        if (ev.chest) {
          hud.screenFlash(0.3);
          sfx.levelUp();
        } else sfx.pickup(ev.frag ? 5 : 3);
        break;
      case 'rareSlain':
        hud.banner(`${ev.name} falls`, `Storied · +${ev.dust} Wishdust`);
        sfx.levelUp();
        break;
      case 'thiefSpawn':
        sfx.pickup(3);
        hud.feedText(`Something glitters on ${ev.map}: a Wishthief is hiding here.`);
        hintOnce('thief', 'A Wishthief (the gold dot on the minimap): it runs when you come near and gets away after 25 seconds. Every hit spills gold; catch it for a burst of loot, a shard and Wishdust.', 10);
        break;
      case 'thiefFlee':
        hud.float(renderer, ev.x, 2.6, ev.z, 'Stop, thief!', 'word perfect');
        break;
      case 'thiefCornered': // (1.85) a quest's thief, half its health gone: it turns and fights
        sfx.parry(true);
        hud.float(renderer, ev.x, 2.8, ev.z, 'Cornered!', 'word warn');
        hud.feedText(`${ev.name} is cornered. It turns to fight.`);
        break;
      case 'thiefCoins':
        sfx.pickup(1);
        hud.float(renderer, ev.x, 2.2, ev.z, `+${ev.gold} gold`, 'word perfect');
        break;
      case 'thiefStumble':
        hud.float(renderer, ev.x, 2.4, ev.z, 'Stumbles!', 'word stun');
        break;
      case 'thiefEscape':
        hud.feedText('The Wishthief got away.');
        break;
      case 'thiefCaught':
        // (1.5.1) the Wishthief (it carries dust) or a Tide thief (the Faith it took): two catches, one event
        if (ev.dust == null) {
          hud.feedText('Thief caught: the Faith comes back, and more.');
          renderer.keepFx(ev);
          break;
        }
        hud.banner('Wishthief caught!', `+1 shard · +${ev.dust} Wishdust · and everything it stole`);
        sfx.levelUp();
        break;
      case 'remnantRise':
        hud.banner(`${ev.name} has risen`, `Tougher, with a new attack (${ev.attack}). It always drops a set piece.`);
        sfx.wave(true);
        break;
      case 'remnantCast':
        hud.float(renderer, ev.x, 3.2, ev.z, ev.name, 'word warn');
        break;
      case 'remnantSlain':
        hud.feedText(`${ev.name}: +${ev.dust} Wishdust`);
        break;
      // --- 0.31: Remnants, world events, the merchant, ascending, glows ----------
      case 'starFeeds':
        hud.float(renderer, ev.bx, 4.5, ev.bz, 'A wish-star feeds it', 'word warn');
        break;
      case 'unwishedBoon':
        if ((ev.hero ?? 0) === (net ? net.pid : 0)) hud.float(renderer, ev.x, 3, ev.z, 'Unwished: +20% damage', 'word perfect');
        break;
      case 'eventStart':
        sfx.wave(false);
        if (ev.kind === 'rune') { // (gear rework, stage 5)
          hud.banner('A rune has appeared', `On ${ev.map}: touch it for twice the EXP for five minutes (everyone near shares it).`);
          hintOnce('rune', 'A rune: follow the green pillar of light (and the dot on the minimap) and touch it. For five minutes you and everyone near you gain twice the EXP.', 9);
        } else if (ev.kind === 'hunt') {
          hud.banner('A Bounty Hunt portal', `On ${ev.map}: step into it for thirty seconds of foes, paid in EXP.`);
          hintOnce('hunt', 'A Bounty Hunt portal: follow the blue pillar of light and step into it. For thirty seconds foes come in waves round it; the more of them you take, the more EXP it pays.', 9);
        } else if (ev.kind === 'breach') {
          hud.banner('An Unbound Breach', `It's torn open on ${ev.map}. Follow the orange pillar and stand at it to start.`);
          hintOnce('breach', 'An Unbound Breach: follow the orange pillar (and the red dot on the minimap). Stand in its ring, then kill what comes through until it is sealed. Stay close: leave it alone too long and it collapses.', 10);
        } else if (ev.kind === 'meteor') {
          hud.banner('A meteor is falling', `On ${ev.map}: something will crawl out of it. Clear the crater for a radiant chest.`);
          hintOnce('meteor', 'World event: a meteor. Follow the orange pillar of light (and the orange dot on the minimap); clear the pack that comes out for a radiant chest.', 9);
        } else {
          hud.banner('A shrine has woken', `On ${ev.map}: stand in its ring to start. Then 15 seconds of waves.`);
          hintOnce('shrine', 'World event: a shrine. Follow the gold pillar of light and stand in its ring: waves come at you for 15 seconds. Hold V to cut them down. You are paid for your share of the damage.', 10);
        }
        break;
      case 'meteorLands':
        sfx.slam();
        hud.banner('A meteor has landed', `${ev.n} things are crawling out. 15 seconds: hold V to cut them down!`);
        hintOnce('surge', `During a world event, V is the Surge (its own bar over your skills): hold it, and every second it cuts down everything close to you (up to ${EVENTS.quick.surgeMax} within ${EVENTS.quick.surgeR} m). You are paid for your share of the damage, so get stuck in.`, 9);
        break;
      case 'huntDone':
        sfx.levelUp();
        hud.banner('Hunt done', `${ev.name} on Nightmare: +${ev.glass} Tearglass. ${ev.left ? `${ev.left} more hunt${ev.left === 1 ? '' : 's'} this week.` : 'All three this week. New ones on Monday.'}`);
        break;
      case 'flashback':
        // (1.9.21) back through the tear: said on arriving (the arrival's own banner would cover it)
        flashbackNext = true;
        break;
      case 'festJob':
        sfx.levelUp();
        hud.banner('Festival job done', `${ev.text}: +${ev.pay} Frostlight Lanterns.${ev.left ? ` ${ev.left} more today.` : ' That\'s all of today\'s.'}`);
        festivalButton();
        if (mode === 'festival') renderFestival();
        break;
      case 'threadAutoUnravel': // (1.13.8)
        hud.feedText(`A ${RARITIES[ev.r] ? RARITIES[ev.r].name : ''} thread came apart into ${ev.skein} Skeins (auto-unravel).`);
        break;
      case 'loomBest':
        hud.feedText(ev.n ? `Woven: your best ${ev.n} threads, the same kinds spread across your skills.` : 'No threads to weave yet.');
        if (mode === 'gear') inventory.render(world);
        break;
      case 'zeroFall': // (1.16.6) Absolute Zero lands: the world cracks with cold
        sfx.impact();
        if (sfx.shatter) { sfx.shatter(); setTimeout(() => sfx.shatter(), 120); }
        if (sfx.formOn) sfx.formOn('frostbinder');
        break;
      case 'dragonRoar': // (1.16.4) Dragonfire: each dragon roars
        if (sfx.dragonRoar) sfx.dragonRoar(!!ev.big);
        break;
      case 'formOn': // (1.14) a form wakes: its sound, and its name for a moment
        if (ev.pact) { sfx.oathOn(); break; }
        if (sfx.formOn) sfx.formOn(ev.spec); // (1.16.5) each its own
        else sfx.oathOn();
        sfx.impact();
        if (ev.name) hud.feedText(`${ev.name}${ev.dur ? ` · ${Math.round(ev.dur)}s` : ''}`);
        break;
      case 'formOff':
        if (ev.why !== 'oath') sfx.cast('e');
        break;
      case 'shadowSink':
        sfx.blink();
        break;
      case 'requiemCut':
        if (ev.last) sfx.impact(); else sfx.hit(true);
        break;
      case 'formRenew': // (1.16.16) Dragonsight renewed by its dragons
        if (!ev.ally) { hud.float(renderer, ev.x, 3.4, ev.z, 'Dragonsight renewed', 'word perfect'); sfx.ping && sfx.ping(); }
        break;
      case 'specLookEarned': { // (1.20.1); (1.21.3) any subclass's
        const nm = { assassin: 'Assassin', shadowdancer: 'Shadowdancer', berserker: 'Berserker' }[ev.spec] || ev.spec;
        hud.banner(`${nm}: ${ev.name}`, `A new look for the ${nm}${ev.spec === 'berserker' ? ': the youth grown, with a bossing form of his own' : ', the face behind the mask'}. Wear it from your Inventory's Cosmetics tab, under Outfit.`);
        updateCosmeticsDot();
        break;
      }
      case 'gathered': // (2.4) a road quest's "bring me these": one found on the fallen enemy
        hud.progress('q:' + ev.id, ev.item || 'Found', ev.n, ev.need, ev.n >= ev.need);
        sfx.questTick && sfx.questTick();
        break;
      case 'wishkinMet': // (1.20) Pip's Special Quest: the Wishkin comes to you
        sfx.levelUp && sfx.levelUp();
        hud.banner('The Wishkin is yours', 'A little wish that hasn\'t decided what to be. It follows you now, as a bunny for the most part. Name it, and pick the shapes it has learned, in your Inventory\'s Cosmetics tab (Tab). Right-click it for a pat.');
        later(2600, () => teach('kin')); // (2.4) and how it fights beside you (its stance chip shows from now)
        break;
      case 'bondUp': // (1.18)
        if (!ev.ally) {
          const J = BOND_JOBS.find((j) => j.at === ev.lv);
          sfx.levelUp && sfx.levelUp();
          hud.banner(`${ev.name} · Bond ${ev.lv}`, J ? `New: ${J.name}. ${J.text}.` : 'You grow closer.');
        }
        break;
      case 'petSpots':
        if (!ev.ally) hud.float(renderer, ev.x, 2.6, ev.z, ev.what === 'chest' ? 'A chest!' : ev.what === 'rare' ? 'A rare beast!' : 'An elite!', 'word');
        break;
      case 'petPocket':
        if (!ev.ally) { sfx.potion ? sfx.potion() : sfx.ui(); hud.float(renderer, ev.x, 3.2, ev.z, 'Your companion\'s potion!', 'word perfect'); }
        break;
      case 'petGift':
        if (!ev.ally) { hud.float(renderer, ev.x, 3.2, ev.z, `+${ev.gold.toLocaleString()} gold`, 'word perfect'); hud.feedText(`Your companion found ${ev.gold.toLocaleString()} gold for you today.`); }
        break;
      case 'chestAppears': // (1.17)
        if (!ev.ally) hud.hint('A Cursed Wishglass Chest is somewhere on this map (it shows on your minimap). Carry it to a Waystone to open it, but every blow lands harder while you hold it, and any blow knocks it from your hands.', 8);
        break;
      case 'chestTaken':
        sfx.pickup && sfx.pickup(3);
        if (!ev.ally) hud.banner('Cursed Wishglass Chest', 'Carry it to a Waystone. Don\'t get hit.');
        break;
      case 'chestDropped':
        sfx.denied();
        if (!ev.ally) hud.float(renderer, ev.fx, 3.0, ev.fz, 'Dropped the chest!', 'word warn');
        break;
      case 'chestOpened':
        sfx.levelUp && sfx.levelUp();
        break;
      case 'wishglass':
        if (!ev.ally) { hud.float(renderer, ev.x, 3.4, ev.z, `+${ev.n} Wishglass${ev.seal ? ' · +1 Starseal' : ''}`, 'word perfect'); hud.feedText(`+${ev.n} Wishglass${ev.seal ? ' and a Starseal' : ''} (${ev.why}).`); }
        break;
      case 'potRolled':
        if (ev.up) { sfx.levelUp && sfx.levelUp(); hud.banner(`${ev.name} Potential`, 'The grade rose.'); } else sfx.ui();
        break;
      case 'potNo':
        sfx.denied();
        hud.hint(ev.why, 4);
        break;
      case 'nmWager':
        sfx.ui();
        break;
      case 'windHold': // (1.16.13) R pressed again too soon: the wind holds
        if (!ev.ally) hud.float(renderer, ev.x, 3.0, ev.z, `The wind holds ${ev.left}s`, 'word');
        break;
      case 'whiteoutCut': // (1.16.13)
        if (ev.last) sfx.impact(); else { sfx.swing(); sfx.hit(true); }
        break;
      case 'whiteoutFull':
        if (!ev.ally) { sfx.ping && sfx.ping(); hintOnce('whiteout', keyed('Whiteout is full: press R to end the Frostblade in ten cuts.'), 6); }
        break;
      case 'whiteoutEmpty':
        if (!ev.ally) { sfx.denied(); hud.float(renderer, ev.x, 3.0, ev.z, `Whiteout ${ev.meter}%`, 'word warn'); }
        break;
      case 'galeFull':
        sfx.ping && sfx.ping();
        break;
      case 'feedBag': // (1.13.8)
        sfx.upgrade();
        hud.feedText(`Fed ${ev.eaten} Immortal${ev.eaten === 1 ? '' : 's'} to your Eternal gear${ev.back > 0 ? ` (+${ev.back.toFixed(1)} Essence back, every piece full)` : ''}.`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'feedBagNone':
        hud.feedText('No Immortal could be fed: none unlocked in your gear box, or every Eternal piece is full.');
        break;
      case 'festBought':
        sfx.upgrade();
        hud.feedText(`From the festival stall: ${ev.name}.`);
        festivalButton();
        if (mode === 'festival') renderFestival(); // (1.13.8) online the purchase lands a moment later: redraw then
        break;
      case 'breachStart':
        hud.banner(`Breach, level ${ev.lv}`, `${ev.n} Unbound in ${ev.secs} seconds. Hold V to cut them down!${ev.twists && ev.twists.length ? ` Twists: ${ev.twists.map((t) => BREACH_TWISTS[t].name).join(', ')}.` : ''}`);
        hintOnce('surge', `During a world event, V is the Surge (its own bar over your skills): hold it, and every second it cuts down everything close to you (up to ${EVENTS.quick.surgeMax} within ${EVENTS.quick.surgeR} m). You are paid for your share of the damage, so get stuck in.`, 9);
        if (ev.twists) for (const t of ev.twists) hintOnce('twist_' + t, `Breach twist, ${BREACH_TWISTS[t].name}: ${BREACH_TWISTS[t].desc}`, 7);
        sfx.wave(true);
        break;
      case 'breachCaptain':
        if (ev.warlord) hud.banner('An Unbound Warlord', "It came through the tear in the Captain's place.");
        else hud.feedText('An Unbound Captain is through.');
        sfx.slam();
        break;
      case 'breachSealed':
        sfx.levelUp();
        if (ev.partial) { hud.banner('The Breach closed', `It closed before it was sealed. Your ${ev.share}% of it: +${ev.glass} Tearglass.`); break; } // (1.9.47)
        hud.banner(`Breach sealed${ev.first ? ` · new best: level ${ev.lv}` : ''}`, `+${ev.glass} Tearglass${ev.double ? ` (doubled: ${ev.left} more double${ev.left === 1 ? '' : 's'} today)` : ''}${ev.together ? ' · +20% for sealing it together' : ''}`);
        if (mode === 'travel') renderTravel();
        break;
      case 'tearwovenDrop':
        sfx.pickup(5);
        gearToast(`From the sealed Breach: <span style="color:${RARITIES[ev.item.rarity].color}">${itemName(ev.item)}</span> (Tearwoven set)`, RARITIES[ev.item.rarity].color);
        break;
      case 'breachBought':
        sfx.pickup(ev.item ? ev.item.rarity : 3);
        if (ev.item) gearToast(`Unbound Cache: <span style="color:${RARITIES[ev.item.rarity].color}">${itemName(ev.item)}</span>`, RARITIES[ev.item.rarity].color);
        else hud.feedText(`Bought: ${ev.name}.`);
        break;
      case 'breachSet':
        if (ev.hunt !== undefined && mode !== 'travel') hud.hint(ev.hunt ? 'Hunting Breaches: one opens soon after you arrive on any map out in the world, and again after each ends.' : 'No longer hunting Breaches.', 6);
        break;
      case 'runeTaken': // (gear rework, stage 5)
        if (!ev.ally) { sfx.upgrade(); hud.banner('Rune of Plenty', `+${ev.more}% EXP for ${Math.round(ev.secs / 60)} minutes`); }
        break;
      case 'huntStart':
        sfx.wave(true);
        hud.banner('Bounty Hunt', `${Math.round(ev.secs)} seconds: take as many as you can`);
        break;
      case 'shrineStart':
        hud.banner('The shrine wakes', `${Math.round(ev.secs)} seconds of waves. Hold V to cut them down!`);
        hintOnce('surge', `During a world event, V is the Surge (its own bar over your skills): hold it, and every second it cuts down everything close to you (up to ${EVENTS.quick.surgeMax} within ${EVENTS.quick.surgeR} m). You are paid for your share of the damage, so get stuck in.`, 9);
        break;
      case 'eventOver': // (1.9.47) over before they all fell: paid by your share
        if (ev.kind !== 'breach') hud.banner(ev.kind === 'meteor' ? 'The meteor pack scattered' : 'The shrine went quiet', `Time's up. ${ev.share}% of it fell.`);
        break;
      case 'eventDone':
        sfx.levelUp();
        if (ev.kind === 'breach') break; // (1.9.1) said by breachSealed
        hud.banner(ev.kind === 'meteor' ? 'The crater is quiet' : 'The shrine holds', 'Every one of them fell: a radiant chest waits there');
        break;
      case 'nmSolo': // (1.9.29)
        hud.feedText(`${ev.name} answers only to the one it rose for: Nightmare bosses are fought alone.`);
        break;
      case 'nmMeasured': // (1.9.31)
        hud.banner(`${ev.name} has your measure`, `A ${ev.mins}-minute fight at the pace you hit.`);
        break;
      case 'nmWithdrew': // (1.9.29)
        hud.banner(`${ev.name} withdrew`, 'Nightmare is fought alone: with someone else here, the world is as it is for everyone.');
        // (1.9.30) and why, in plain words, for anyone left wondering where their boss went
        hud.hint(`Why did ${ev.name} leave? Nightmare is fought alone. Someone joined you on this map, so the Nightmare boss withdrew and the world here is the standard one while you're together. To fight it on Nightmare, come back on your own (leave the party, or go to a map nobody else is on).`, 14);
        break;
      case 'keepTribute': // (1.9.36)
        if (ev.none) hud.feedText('The keep is too small to pay a tribute yet.');
        else if (ev.taken) hud.feedText('The Royal Tribute has been taken today. It comes again tomorrow.');
        else {
          sfx.levelUp();
          hud.banner('The Royal Tribute', `+${ev.fragments} Fragments, +${ev.dust} Wishdust, +${ev.tickets} shards${ev.sigils ? `, +${ev.sigils} Sigils` : ''}${ev.essence ? `, +${ev.essence} Eternity Essence` : ''}${ev.items.length ? `, and ${ev.items.join(', ')}` : ''}`);
        }
        if (mode === 'talk') renderTalk();
        break;
      case 'nightmareEssence': // (1.9.28)
        hud.feedText(`${ev.name} on Nightmare: +${ev.n} Eternity Essence.`);
        if (ev.best) hud.banner('A new best', `${ev.n} Essence from one Nightmare boss${ev.was ? ` (was ${ev.was})` : ''}. See where it stands on the Nightmare Board in any town.`); // (1.9.35)
        break;
      case 'eventPaid': // (1.9.27) what seeing a world event through paid (by world tier)
        if (ev.kind === 'hunt') { if (!ev.ally) hud.feedText(`The Bounty Hunt pays you for ${ev.share}% of it${ev.mult > 1 ? ` (×${ev.mult}, Nightmare)` : ''}: +${Number(ev.exp).toLocaleString()} EXP.`); break; } // (gear rework, stage 5)
        hud.feedText(`${ev.kind === 'breach' ? 'The Breach' : ev.kind === 'meteor' ? 'The meteor' : 'The shrine'} pays you for ${ev.share}% of its damage${ev.mult > 1 ? ` (×${ev.mult}, Nightmare)` : ''}: +${ev.fragments} Immortal Fragments, +${ev.dust} Wishdust, +${ev.tickets} shard${ev.tickets === 1 ? '' : 's'}${ev.sigil ? ', a Remnant Sigil' : ''}.`);
        if (ev.item) {
          sfx.levelUp();
          hud.banner(ev.items > 1 ? `${ev.items} Immortals` : 'An Immortal', `${ev.item.name || 'An Immortal'}${ev.items > 1 ? ' and more' : ''}, for your part in it`);
        }
        break;
      case 'eventFail':
        if (ev.kind === 'rune' || ev.kind === 'hunt') { hud.feedText(ev.kind === 'rune' ? 'The rune faded before anyone touched it.' : 'The Bounty Hunt portal closed: nobody stepped in.'); break; } // (gear rework, stage 5)
        if (ev.kind === 'breach') {
          hud.feedText(ev.faded ? 'The Breach closed again before anyone came.' : ev.left ? 'The Breach collapsed: nobody stayed to hold it.' : 'Out of time: the Breach closed on its own, and the Unbound pulled back.');
          break;
        }
        hud.feedText(ev.kind === 'meteor' ? 'The meteor pack scattered.' : ev.faded ? 'The shrine went dark again.' : 'The shrine went dark: no one held it.');
        break;
      case 'merchantArrive':
        sfx.pickup(3);
        hud.feedText(`A travelling merchant has set up on ${ev.map}, for 3 minutes.`);
        if (ev.immortal || ev.fragments) hud.banner('A travelling merchant', ev.immortal ? `He has an Immortal for sale${ev.fragments ? `, and ${ev.fragments} Immortal Fragments` : ''}. Follow the brown dot.` : `He has ${ev.fragments} Immortal Fragments for sale. Follow the brown dot.`);
        hintOnce('merchant', 'A travelling merchant (the brown dot on the minimap): walk up and right-click him to see his wares. Mystery gear, Wishdust and set pieces, for gold or shards.', 9);
        break;
      case 'merchantLeave':
        hud.feedText('The travelling merchant has moved on.');
        if (mode === 'talk' && talkTo === 'merchant') setMode('play');
        break;
      // (0.80) the Wishkeep
      case 'keepFounded':
        sfx.levelUp();
        hud.banner('The Wishkeep', `People have come looking for the one who ended the Quiet. They brought what they had: ${ev.faith} Faith. Read the Wishes board, and speak to them.`);
        hintOnce('keep', 'The Wishkeep: answer wishes at the board for Faith and Wishstone, raise the keep and its halls at the Hearth, and call the night there when you are ready.', 12);
        break;
      case 'keepLocked':
        hud.feedText('The Wishkeep opens once any class on your account has beaten the Quiet.');
        sfx.denied();
        break;
      case 'keepAlone':
        hud.feedText('The Wishkeep is your own: go there alone, or from the server world, where it is a copy of your own.');
        sfx.denied();
        break;
      case 'keepWishDone':
        sfx.pickup(3);
        hud.feedText(`${ev.who}'s wish is done. Answer it at the Wishes board in the Wishkeep.`);
        break;
      case 'keepShort':
        sfx.denied();
        talkNote = ev.what === 'repair' ? `The Hearth is dark, so no night can be called. Mend it here at the Hearth: "Mend the keep" below (${ev.need} Wishstone for the Hearth; you have ${ev.have}).` : ev.what === 'night' ? `The faithful will raise it once Night ${ev.need} is held (your best: ${ev.have}).` : ev.what === 'sigils' ? `Not enough Ascension Sigils: ${ev.need} needed, you have ${ev.have}. Hold nights to earn them (more the deeper the night).` : ev.what === 'stone' && ev.mend ? 'No Wishstone to mend with. Answer wishes on the board (most pay Wishstone), or trade Faith for it at the Market.' : ev.what === 'stone' ? 'Not enough Wishstone.' : ev.what === 'faith' || ev.what === 'tier' || ev.what === 'hall' ? `Not enough yet: ${ev.need.toLocaleString()} Faith needed, you have ${ev.have.toLocaleString()}${ev.stone ? `, and ${ev.stone} Wishstone` : ''}.` : `Not enough: ${ev.need.toLocaleString()} needed, you have ${ev.have.toLocaleString()}.`;
        if (mode === 'play') hud.feedText(talkNote);
        if (mode === 'talk') renderTalk();
        break;
      case 'keepStory':
        sfx.ui();
        showChapter(ev.ch);
        break;
      case 'keepAnswered':
        sfx.questDone();
        hud.feedText(`${ev.who} is grateful: +${ev.faith} Faith${ev.stone ? `, +${ev.stone} Wishstone` : ''}${ev.level ? `. ${ev.who} is now level ${ev.level}` : ''}.`);
        if (mode === 'talk' && (talkTo === 'wishes' || SETTLERS[talkTo])) renderTalk(); // (1.9.23) or the settler, handed in to them
        break;
      case 'keepTier':
        sfx.levelUp();
        hud.banner(`The Wishkeep · tier ${ev.numeral}`, `${ev.name}.${ev.came.length ? ` ${ev.came.join(' and ')} will be waiting by the fire next time you come home.` : ''}`);
        if (mode === 'talk') renderTalk();
        break;
      case 'keepHallShut':
        sfx.denied();
        talkNote = ev.down ? `${ev.name} is wrecked: mend it at the Hearth first.` : `${ev.name} opens once a ${CLASSES[ev.cls].name} on your account has beaten the Quiet, and works once it is raised to level 1.`;
        if (mode === 'talk') renderTalk();
        break;
      case 'keepHallUp':
        sfx.upgrade();
        hud.feedText(`${ev.name} is level ${ev.level} now.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'tideStart':
        sfx.levelUp();
        hud.banner(ev.omen ? `The night is coming · ${[ev.omen, ev.omen2].filter(Boolean).map((o) => OMENS[o].name).join(' and ')}` : 'The night is coming', ev.heroes ? `${ev.heroes} hero${ev.heroes > 1 ? 'es' : ''} at their posts. You are the keep's god tonight: Q Judgement (what they strike), W Benediction (keep them fighting), E Hallowed Ground (where they hold), R to Incarnate. Hover a card to see what it does.` : 'Nobody stands at the posts. Your miracles (Q, W, E) and R, to Incarnate and fight, are all that keep the night off. Raise heroes at the Hearth.');
        break;
      case 'keepAscended':
        sfx.levelUp();
        hud.banner(`${ev.name} ascends`, `${HERO_RARITY.names[ev.rar]}: stronger in every way.${HERO_RARITY.perk[ev.rar] ? ' ' + HERO_RARITY.perk[ev.rar] : ''}`);
        if (ev.rar >= HERO_RAR_MAX) sfx.eternal();
        if (mode === 'talk') renderTalk();
        break;
      case 'keepGeared':
        sfx.ui();
        if (ev.all) hud.feedText('Every hero wears the best the Armory has.');
        refreshMenus();
        if (mode === 'talk') renderTalk();
        break;
      case 'keepSalvaged':
        sfx.ui();
        hud.feedText(`Broke down ${ev.n} piece${ev.n > 1 ? 's' : ''} of Hero gear: +${ev.stone} Wishstone.`);
        refreshMenus();
        break;
      case 'troopUnbroken':
        hud.feedText('Unbroken: a hero refuses to fall.');
        renderer.keepFx({ type: 'troopFall', x: ev.x, z: ev.z });
        break;
      case 'possess':
        // (0.92) into the Seraph, or out of it
        if (ev.on) {
          sfx.levelUp();
          renderer.shoulder.yaw = Math.atan2(-ev.z, -ev.x);
          renderer.shoulder.pitch = 0.4;
          renderer.keepFx({ type: 'possessFx', x: ev.x, z: ev.z, on: true });
          hud.feedText(`You take up the Seraph (level ${ev.lvl}): left click looses holy light; Q, E, Shift and R are its skills. Y to leave it.`);
        } else {
          renderer.keepFx({ type: 'possessFx', x: ev.x, z: ev.z, on: false });
          if (ev.fell) {
            sfx.denied();
            hud.banner('The Seraph is felled', `It is only stone for ${ev.rest} seconds. You are the keep's god again.`);
          } else hud.feedText('You leave the Seraph; it stands on its plinth again.');
        }
        if (mode === 'talk') renderTalk();
        break;
      case 'statueRaised':
        sfx.levelUp();
        hud.banner('The Seraph is raised', `The faithful have carved an angel by the Hearth (level ${ev.lvl}). Press Y anywhere in your keep to take it up.`);
        renderer.keepFx({ type: 'possessFx', x: ev.x, z: ev.z, on: true });
        if (mode === 'talk') renderTalk();
        break;
      case 'statueLevel':
        sfx.levelUp();
        hud.feedText(`The Seraph grows: level ${ev.lvl}${ev.lvl >= ev.cap ? ' (as high as your best Night)' : ''}.${ev.unlocked && ev.unlocked.length ? ` It learns ${ev.unlocked.join(', ')}.` : ''}`);
        if (mode === 'talk') renderTalk();
        break;
      case 'statueXp': {
        // (0.94) the Seraph learns from what it fells: a little gold number, and the bar flashes
        const pp = world.player;
        if (pp && pp.possess) {
          hud.float(renderer, pp.x, 3.4, pp.z, `+${ev.n} Seraph`, 'word perfect');
          const xf = $('xp-fill');
          xf.classList.remove('pulse');
          void xf.offsetWidth;
          xf.classList.add('pulse');
        }
        break;
      }
      case 'lootDrop':
        // (0.96) the rarest drops are heard and seen: an Immortal chimes; an Eternal stops the world a moment
        if (ev.ally) break;
        if (ev.rarity >= 7) {
          sfx.eternal();
          hud.screenFlash(0.35);
          hud.banner('An Eternal has fallen', 'White and crimson, on the ground: an Eternal. Take it before you go.');
        } else if (ev.rarity >= 6) sfx.dropChime(6); // (1.4.1) heard as it falls (not one of the pickups); (1.4.3) once for a pile
        break;
      case 'walkPace':
        hud.feedText(ev.on ? 'Walking at an even pace. Ctrl or Caps Lock to run again.' : 'Running. Ctrl or Caps Lock to walk.'); // (0.94)
        break;
      case 'statueTier':
        sfx.levelUp();
        hud.banner(`The Seraph is ${ev.name}`, `Its light grows: it strikes harder and stands longer.${ev.opened && ev.opened.length ? ` It learns ${ev.opened.join(', ')}.` : ''}`);
        if (mode === 'talk') renderTalk();
        break;
      case 'trialStart':
        sfx.levelUp();
        hud.banner('The Eternal trial', `${ev.name} opens its eyes. Keep moving: its stares fall where you are going.`);
        break;
      case 'trialEnd':
        if (ev.won) {
          sfx.eternal();
          hud.screenFlash(0.4);
          hud.banner('The Seraph is Eternal', `Omnividens closes its eyes (${ev.t} seconds). White and crimson light: the Seraph has learnt Ascension.`);
        } else {
          sfx.denied();
          hud.banner('The trial is lost', 'The eyes close and the sky shuts. Mend the Seraph and try again, from its plinth.');
        }
        if (mode === 'talk') renderTalk();
        break;
      case 'seraphMend':
        hud.float(renderer, ev.x, 3.2, ev.z, `+${ev.n}`, 'heal');
        break;
      case 'statueSkill':
        sfx.ui();
        hud.feedText(`The Seraph's ${{ q: 'Q', w: 'E', e: 'Shift', r: 'R' }[ev.slot]} is now ${ev.name}.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'statueOffered':
        sfx.pickup(2);
        if (mode === 'talk') renderTalk();
        break;
      case 'statueResting':
        sfx.denied();
        hud.feedText(`The Seraph is only stone for now: it wakes in ${ev.t} seconds.`);
        break;
      case 'statueNone':
        sfx.denied();
        hud.feedText(`No Seraph stands by the Hearth yet. Hold Night ${ev.need} and the faithful can raise one (at its plinth, beside the Hearth).`);
        break;
      case 'statueWakes':
        hud.feedText('The Seraph wakes: Y to take it up.');
        break;
      case 'keepWalk':
        if (ev.on) {
          renderer.shoulder.yaw = -Math.PI / 2;
          renderer.shoulder.pitch = 0.45;
          hud.feedText('Walking your keep over your shoulder: W A S D to move, the mouse to look. K to go back above.');
        }
        break;
      case 'incarnateChannel':
        sfx.ui();
        renderer.shoulder.yaw = -Math.PI / 2; // (0.85) facing up the screen, as the view from above did
        renderer.shoulder.pitch = 0.45;
        hud.feedText('Gathering aura where you will land…');
        renderer.keepFx(ev);
        break;
      case 'incarnate':
        sfx.levelUp();
        hud.banner('Incarnate', `${ev.saved || ev.raised ? `Your landing ${ev.raised ? `raised ${ev.raised} and ` : ''}shielded ${ev.saved} hero${ev.saved === 1 ? '' : 'es'}. ` : ''}${ev.dur} seconds on the field, over your shoulder.`);
        renderer.keepFx(ev);
        break;
      case 'incarnateEnd':
        if (ev.fell) sfx.denied();
        hud.feedText(ev.fell ? 'Struck down: you rise again as the keep\'s god (miracles on Q, W, E).' : 'The incarnation fades: miracles on Q, W, E again.');
        renderer.keepFx(ev);
        break;
      case 'tideWave':
        hud.feedText(`Wave ${ev.wave} of ${ev.of}: ${ev.n} of them, from four ways in.${(ev.specials || []).filter((f) => f !== 'tidecaller').length ? ` Among them: ${ev.specials.filter((f) => f !== 'tidecaller').map((f) => FOES[f].name).join(', ')}.` : ''}`);
        break;
      // (0.84) the night's stranger children
      // (0.86) raids
      case 'nightBusy': // (0.99.4)
        sfx.denied();
        hud.banner(ev.raid ? 'A raid is at the gates' : 'The night is already here', ev.raid ? `Hold this raid (Night ${ev.level}) first; then call your Night.` : `Night ${ev.level} is under way.`);
        break;
      case 'nightPick': // (0.99.4)
        keepNight = ev.level;
        break;
      case 'raidWarn':
        sfx.denied();
        hud.banner('Horns at the gates', `A raid, in ${ev.in} seconds: one wave of the Unmade (Night ${ev.level}). Your heroes will meet it; R to Incarnate if they need you.`);
        break;
      case 'raidEnd':
        if (ev.away) break;
        if (ev.won) {
          sfx.levelUp();
          const gear = (ev.gear || []).map((g) => `<span style="color:${RARITIES[g.r].color}">${RARITIES[g.r].name} ${esc(g.name)}</span>`).join(', ');
          hud.banner('The raid is beaten', `+${ev.faith.toLocaleString()} Faith, +${ev.stone} Wishstone.${ev.wrecked.length ? ` Wrecked: ${ev.wrecked.join(', ')}.` : ''}`);
          if (gear) gearToast(`Hero gear for the Armory: ${gear}`);
        } else {
          sfx.denied();
          hud.banner('The raid broke through', `The Hearth went dark.${ev.wrecked.length ? ` Wrecked: ${ev.wrecked.join(', ')}.` : ''} Mend the keep at the Hearth (Wishstone).`);
        }
        if (mode === 'talk') renderTalk();
        break;
      case 'keepRaidsAway': {
        const lost = ev.raids - ev.held;
        const gear = (ev.gear || []).map((g) => `<span style="color:${RARITIES[g.r].color}">${RARITIES[g.r].name} ${esc(g.name)}</span>`).join(', ');
        hud.banner('While you were away', `The Unmade raided ${ev.raids} time${ev.raids > 1 ? 's' : ''}. Your heroes held ${ev.held}${lost ? `, and ${lost} broke through` : ''}. +${ev.faith.toLocaleString()} Faith, +${ev.stone} Wishstone.${ev.wrecked.length ? ` Wrecked: ${ev.wrecked.join(', ')} (mend them at the Hearth).` : ''}`);
        if (gear) gearToast(`Your heroes won Hero gear: ${gear}`);
        if (mode === 'talk') renderTalk();
        break;
      }
      case 'keepRaidsSet':
        hud.feedText(ev.on ? 'Raids on: the Unmade will come now and then.' : 'Raids off.');
        if (mode === 'talk') renderTalk();
        break;
      case 'tideBoss':
        sfx.denied();
        hud.banner(ev.name, 'The night\'s king comes with the last wave. Keep your heroes out of its slam.');
        break;
      case 'tideBossRage':
        hud.feedText('The Tidecaller rages: faster, and calling more often.');
        renderer.keepFx(ev);
        break;
      case 'tideBossDown':
        sfx.levelUp();
        hud.banner('The Tidecaller falls', 'Its own Hero gear waits for you at morning.');
        renderer.keepFx(ev);
        break;
      case 'thiefStole':
        hud.feedText(`An Ember Thief took Faith from ${ev.from}: catch it before it reaches the dark!`);
        renderer.keepFx(ev);
        break;
      case 'thiefEscaped':
        sfx.denied();
        hud.feedText('A thief got away with the Faith: this night pays less.');
        renderer.keepFx(ev);
        break;
      case 'rotSplit':
        hud.feedText('The Rotmother breaks apart: three Rotlings crawl from her.');
        renderer.keepFx({ ...ev, type: 'cinderBurst', r: 2.5 });
        break;
      case 'mournerRaise':
      case 'cinderBurst':
      case 'tideCall':
      case 'tideSlamWarn':
      case 'tideSlam':
      case 'starWarn':
      case 'starFall':
        renderer.keepFx(ev);
        break;
      case 'tideEnd':
        if (ev.won) {
          sfx.levelUp();
          const gear = (ev.gear || []).map((g) => `<span style="color:${RARITIES[g.r].color}">${RARITIES[g.r].name} ${esc(g.name)}</span>`).join(', ');
          const stars = ev.stars ? ' ' + '★'.repeat(((ev.stars & 1) ? 1 : 0) + ((ev.stars & 2) ? 1 : 0) + ((ev.stars & 4) ? 1 : 0)) : '';
          hud.banner((ev.first ? `Night ${ev.level} held` : 'Morning') + stars, `The keep held.${ev.newStars ? ` ${ev.newStars} new star${ev.newStars > 1 ? 's' : ''}!` : ''}${ev.boss ? ' The Tidecaller fell.' : ''}${ev.stolen ? ` ${ev.stolen} thie${ev.stolen > 1 ? 'ves' : 'f'} got away.` : ''} +${ev.faith.toLocaleString()} Faith, +${ev.stone} Wishstone, +${ev.sigils} Sigil${ev.sigils > 1 ? 's' : ''}.${ev.wrecked.length ? ` Wrecked: ${ev.wrecked.join(', ')} (mend at the Hearth).` : ''}${ev.first && ev.level < NIGHT.max ? ` Night ${ev.level + 1} is open.` : ''}`);
          if (gear || ev.salvaged) gearToast(`${gear ? `Hero gear for the Armory: ${gear}` : 'No Hero gear kept'}${ev.salvaged ? ` (${ev.auto ? `${ev.auto} broken down as you chose` : 'the Armory was full'}: +${ev.salvaged} Wishstone)` : ''}`);
          if ((ev.gear || []).some((g) => g.r >= 6)) sfx.eternal();
          if (ev.autoNext) autoNightCount(ev.autoNext, ev.autoWait); // (1.9.53) Keep going
        } else {
          sfx.denied();
          hud.banner('The Hearth went dark', `The night is lost.${ev.wrecked.length ? ` Wrecked: ${ev.wrecked.join(', ')}.` : ''} Nobody was taken. Walk to the Hearth and choose "Mend the keep" (Wishstone) before the next night; the board's wishes pay Wishstone.`);
        }
        if (ev.autoStop) {
          // (1.9.53) why Keep going stopped here
          const why = { stars: `Night ${ev.level} was held with ${ev.autoStop.n} star${ev.autoStop.n === 1 ? '' : 's'}, fewer than ${ev.autoStop.want}`, last: 'that was the last Night there is', at: `you asked it to stop after Night ${ev.autoStop.at}`, lost: 'the night was lost' }[ev.autoStop.stop];
          if (why) hud.feedText(`Keep going stopped: ${why}.`);
        }
        if (mode === 'talk') renderTalk();
        break;
      case 'autoNight':
        if (ev.what === 'halted') { autoNightCount(0); hud.feedText('Keep going: the next Night was not called.'); }
        break;
      case 'keepAutoNightSet':
        if (!ev.on) autoNightCount(0);
        if (mode === 'talk') renderTalk();
        break;
      // (0.81) the keep's heroes, halls and miracles
      case 'troopHit':
      case 'troopSkill':
      case 'troopHeal':
      case 'troopMeteor':
      case 'troopDodge':
      case 'foeHit':
      case 'buildHit':
      case 'miracle':
        renderer.keepFx(ev);
        if (ev.type === 'miracle') sfx.ui();
        break;
      case 'troopFall':
        hud.feedText(`${ev.name} has fallen. Mend (W) where they lie raises them.`);
        renderer.keepFx(ev);
        break;
      case 'troopRaised':
        hud.feedText(`${ev.name} rises again.`);
        renderer.keepFx(ev);
        break;
      case 'buildWrecked':
        sfx.denied();
        if (ev.id === 'hearth') hud.banner('The Hearth is wrecked', '');
        else hud.feedText(`${ev.name} is wrecked: it does no work until it is mended at the Hearth (Wishstone).`);
        renderer.keepFx(ev);
        break;
      case 'miracleMiss':
        hud.feedText('Ward needs a building near where you aim.');
        sfx.denied();
        break;
      case 'keepRecruited':
        sfx.levelUp();
        hud.feedText(`${ev.name}, a ${CLASSES[ev.cls].name.toLowerCase()}, joins the keep.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'keepAutoBless': // (0.99.4)
        if (mode === 'talk') renderTalk();
        break;
      case 'keepBlessAuto': // (0.99.4) bought by themselves as the night was called
        if (ev.got.length) hud.feedText(`Blessed for this night: ${ev.got.join(', ')}.`);
        if (ev.short.length) hud.feedText(`Not enough Faith to bless with ${ev.short.join(', ')}.`);
        break;
      case 'keepDismissed':
        hud.feedText(`${ev.name} goes home.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'keepTrained':
      case 'keepArmed':
      case 'keepLearned':
      case 'keepBlessed':
      case 'keepTraded':
      case 'keepRepaired':
        sfx.upgrade();
        hud.feedText(ev.type === 'keepTrained' ? `${ev.name} is level ${ev.lvl} now.` : ev.type === 'keepArmed' ? `${ev.name}: gear ${ev.gear}.` : ev.type === 'keepLearned' ? `${ev.name} learned ${ev.skill}.` : ev.type === 'keepBlessed' ? `${ev.name}, for the next night.` : ev.type === 'keepRepaired' ? (ev.left ? `Mended with ${ev.stone} Wishstone${ev.hearth ? ' (the Hearth is lit again)' : ''}; ${ev.left} more mends the rest.` : `The keep is mended (${ev.stone} Wishstone).`) : ev.dir === 'sell' ? `Sold ${(ev.stone || 10).toLocaleString()} Wishstone for ${(ev.faith || 0).toLocaleString()} Faith.` : `Bought ${(ev.stone || 0).toLocaleString()} Wishstone for ${(ev.faith || 0).toLocaleString()} Faith.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'keepFull':
        sfx.denied();
        talkNote = `The keep has room for ${ev.cap} heroes at this tier. Raise it at the Hearth for more.`;
        if (mode === 'talk') renderTalk();
        break;
      case 'keepMaxed':
        sfx.denied();
        talkNote = ev.what === 'rank' ? `${ev.name} needs ${ev.hall} at level ${ev.rank}.` : ev.what === 'stage' ? `${ev.name} opens when the keep grows to ${GROWTH.names[ev.stage]}.` : ev.what === 'seraphLvl' ? `${ev.name} opens when the Seraph reaches level ${ev.lvl}.` : ev.what === 'seraphTier' ? `${ev.name} opens when the Seraph is ${ev.tier}.` : ev.what === 'seraphTierLvl' ? `The Seraph can be raised to ${ev.tier} at level ${ev.lvl}.` : ev.what === 'seraphTrial' ? 'Eternal is won in the trial, not bought.' : ev.what === 'seraphTrialLocked' ? `The Eternal trial opens to an Immortal Seraph at level ${ev.lvl}.` : ev.what === 'level' ? `${ev.name} is as high as it goes.` : `${ev.name} is as far as this hall can take them: raise the hall.`;
        if (mode === 'talk') renderTalk();
        break;
      case 'keepProduced':
        hud.feedText(`While you were away (${ev.hours} hours): +${ev.faith.toLocaleString()} Faith${ev.stone ? `, +${ev.stone.toLocaleString()} Wishstone` : ''} from the keep's works.`);
        break;
      case 'keepKingdom': // (1.9.33)
        sfx.eternal();
        hud.banner(`${ev.name}`, 'The Hearth burns Eternal, and the Wishkeep is a kingdom: the land grows, a castle rises and a wall goes round it, and it can hold more heroes. You will see it the next time you come through the Waygate.');
        break;
      case 'keepGrew':
        sfx.levelUp();
        hud.banner(`The keep grows: ${ev.name}`, 'More room, more roofs, more people. You will see it the next time you come through the Waygate.');
        break;
      case 'keepWorkUp':
        sfx.upgrade();
        hud.feedText(`${ev.name} is level ${ev.level} now.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'keepBuildTier':
        sfx.upgrade();
        if (ev.tier >= 6) sfx.eternal();
        hud.banner(`${ev.name}: ${buildTierInfo(ev.tier).name}`, BUILD_TIER.perk[ev.id](ev.tier)); // (1.9.33) Immortal +N, Eternal
        if (mode === 'talk') renderTalk();
        break;
      case 'keepTierShut':
        sfx.denied();
        hud.feedText(ev.id === 'hearth' ? 'The Hearth can be raised through the tiers once the keep is at tier III.' : 'A building can be raised through the tiers once its hall is at its last level.');
        break;
      case 'bountyDone':
        hud.feedText(`Bounty done: ${ev.text}. Claim it at the board in Haven.`);
        if (hud.isTracked('b:' + ev.text)) { hud.progress('b:' + ev.text, ev.text, 1, 1, true); sfx.questReady(); } // (1.9.48)
        else sfx.pickup(3);
        break;
      case 'bountyStep': // (1.9.48) a tracked job moves
        if (hud.isTracked('b:' + ev.text)) { hud.progress('b:' + ev.text, ev.text, ev.n, ev.need); sfx.questTick(); }
        break;
      // (1.10) the Loom, and Act II's tricks
      case 'threadFound': {
        const t = { k: ev.k, k2: ev.k2, r: ev.r };
        const nm = threadName(t, RARITIES[ev.r].name);
        hud.feedColored(nm, RARITIES[ev.r].color, ' found. Weave it in the Loom (your Inventory).'); // (1.11.2) it showed the raw <span>
        if (ev.r >= 6) sfx.eternal(); else sfx.pickup(Math.min(5, ev.r + 1));
        if (ev.x != null) hud.float(renderer, ev.x, 2.6, ev.z, '❋ Thread', 'word thread');
        if (mode === 'gear') inventory.render(world);
        break;
      }
      case 'skeinFound':
        if (ev.x != null && ev.n > 0) hud.float(renderer, ev.x, 2.2, ev.z, `+${ev.n} Skein${ev.n === 1 ? '' : 's'}`, 'word skein');
        break;
      case 'loomOpen':
        hud.banner('The Loom', ev.sockets ? `Threads can be woven onto each skill (${ev.sockets} a skill). Dimension Step can be lengthened up to level ${ev.cap}. Open your gear, and choose the Loom.` : `Dimension Step can be lengthened, up to level ${ev.cap}. Open your gear, and choose the Loom.`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'stepLonger':
        sfx.levelUp();
        hud.banner(`Dimension Step: level ${ev.lv}`, `Each Step now deals ${ev.secs} seconds of your boss damage.${ev.milestones && ev.milestones.length ? ` New: ${ev.milestones.join(', ')}.` : ''}`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'loomShort':
        sfx.denied();
        hud.feedText(ev.capped ? 'The Step is as long as the story allows for now.' : `Not enough Skeins: ${ev.need.toLocaleString()} needed, ${ev.have.toLocaleString()} in hand.`);
        break;
      case 'loomFull':
        sfx.denied();
        hud.feedText(`${ev.slot.toUpperCase()} has no free socket (${ev.sockets} a skill for now). Take a thread off it first.`);
        break;
      case 'threadWoven':
      case 'threadUnwoven':
      case 'threadLock':
        sfx.ui();
        if (mode === 'gear') inventory.render(world);
        break;
      case 'threadsUnravelled':
        sfx.scrapSoft();
        hud.feedText(`Unravelled ${ev.n} thread${ev.n === 1 ? '' : 's'}: +${ev.skein.toLocaleString()} Skeins.`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'wounded': // (1.10.3)
        hud.feedText(`A grievous wound: healing is halved for ${ev.secs} s.`);
        break;
      case 'cageRise':
        sfx.slam && sfx.slam();
        break;
      // (1.11) Act III: the Clockless's tick, Maelis's Stolen Step, and Mending
      case 'tick': {
        // (1.11.3) the Clockless's, or a Sentinel's near you (not every Sentinel's on the map)
        const me = world.player;
        if (ev.rewind || (me && Math.hypot(ev.x - me.x, ev.z - me.z) < 16)) sfx.tick();
        break;
      }
      case 'blink':
        sfx.blink();
        break;
      case 'stolenStart': {
        sfx.slow();
        let veil = document.getElementById('stolen-veil');
        if (!veil) { veil = document.createElement('div'); veil.id = 'stolen-veil'; document.body.appendChild(veil); }
        veil.className = 'on' + (ev.gauge ? ' v' : '');
        clearTimeout(veil._t);
        veil._t = setTimeout(() => (veil.className = ''), ev.hold * 1000 + 300);
        hud.feedText(ev.gauge ? 'Time stops. Press <kbd>V</kbd> now to Step inside it, or parry as it restarts!' : 'Time stops. Parry the moment it restarts!');
        break;
      }
      case 'limitNotReady': // (1.11.5) V pressed before the gauge is full
        hud.hint(`Dimension Step is ${ev.pct}% charged. It fills as you fight, and faster when you parry.`, 2);
        break;
      case 'lightOpen': // (1.11.8) Her light (Act IV)
        sfx.eternal();
        hud.hint('A pool of light opens. Stand in it to break the shield!', 4);
        break;
      case 'lightBreak':
        sfx.parry(true);
        hud.feedText('The light breaks the shield. It staggers!');
        break;
      case 'bossWakes': // (1.11.7) a story boss that was waiting for you: the fight starts
        sfx.wave(true);
        hud.feedText(`${ev.name} stirs.`);
        break;
      case 'surgeFar': // (1.11.5)
        hud.hint(`The surge works near the ${ev.kind === 'breach' ? 'Breach' : ev.kind === 'meteor' ? 'meteor' : 'shrine'}: it is ${ev.d} m away. Get within ${ev.reach} m, then hold V.`, 3);
        break;
      case 'stolenEnd':
      case 'stolenBroken': {
        const veil = document.getElementById('stolen-veil');
        if (veil) veil.className = '';
        if (ev.type === 'stolenEnd') { sfx.parryStart(); break; }
        sfx.eternal();
        hud.feedText('You Step inside her stopped moment. Her cuts never land.');
        break;
      }
      case 'threadMended':
        sfx.upgrade();
        hud.feedText(`Mended: ${threadName({ k: ev.k, k2: ev.k2, r: ev.r }, RARITIES[ev.r].name)} (−${ev.cost.toLocaleString()} Skeins).`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'loomMendNo':
        sfx.denied();
        hud.feedText(ev.why === 'skein' ? `Mending needs ${ev.need.toLocaleString()} Skeins (you have ${ev.have.toLocaleString()}).` : 'Mending takes three spare, unlocked threads of the same rarity.');
        break;
      case 'tether':
        sfx.denied();
        hud.feedText('A thread binds you! Run until it snaps, or cut it with <kbd>V</kbd>.');
        break;
      case 'tetherEnd':
        if (ev.why === 'snap' || ev.why === 'cut') { sfx.parry(false); hud.feedText(ev.why === 'cut' ? 'The Step cuts the thread.' : 'The thread snaps.'); }
        break;
      case 'gaugeStolen':
        sfx.denied();
        hud.feedText(`${ev.by} takes ${ev.n}% of your Dimension Step gauge. Parry the next one!`);
        break;
      case 'gaugeWon':
        sfx.parry(true);
        hud.feedText(`Parried! You take ${ev.n}% of Dimension Step's gauge from ${ev.from}.`);
        break;
      case 'bountiesClaimed': // (1.9.48)
        if (ev.n > 1) hud.feedText(`Took the rewards for ${ev.n} jobs.`);
        if (mode === 'talk') renderTalk();
        break;
      case 'bountyClaimed':
        sfx.upgrade();
        talkNote = `Claimed: ${rewardLine(ev.reward)}.`;
        if (mode === 'talk') renderTalk();
        refreshMenus();
        break;
      case 'bountySwapped':
        sfx.ui();
        if (mode === 'talk') renderTalk();
        break;
      case 'libStep': // (gear rework, stage 7) the Eternal weapon's waking
        if (!ev.ally) {
          if (ev.step === 3) { sfx.levelUp(); hud.banner('Your Eternal weapon wakes', `${ev.name}: a skill of its own, on 4`); }
          else if (ev.step === 2) hud.banner('The Eternal stirs', `Five bosses beaten with it. Give the forge ${LIB.fragments} Eternal Fragments to wake it (the Eternal tab).`);
          else if (ev.n) hud.feedText(`The Eternal weapon remembers: ${ev.n} of ${LIB.bosses} bosses.`);
          else hud.banner('The Eternal stirs', `Beat ${LIB.bosses} bosses of level ${LIB.bossLevel} or more with it in your hand.`);
          refreshMenus();
        }
        break;
      case 'lairChoice': // (gear rework, stage 6) a boss's door stone: Normal or Hard
        $('lair-pick-name').textContent = ev.name;
        $('lair-pick').classList.remove('hidden');
        break;
      case 'lairStart':
        $('lair-pick').classList.add('hidden');
        if (ev.diff === 'hard') { sfx.wave(true); hud.banner(`${ev.name} · Hard`, 'Three times its health, and it hits harder'); }
        break;
      case 'gearCrafted': // (gear rework, stage 4) the Anvil's crafting, the Boss Coin shop
        if (!ev.ally) { sfx.upgrade(); hud.feedText(`${ev.shop ? 'Bought' : 'Crafted'}: ${ev.name}.`); refreshMenus(); }
        break;
      case 'craftOpened':
        if (!ev.ally) hud.feedText(`The ${GEAR_SETS[ev.tier] ? GEAR_SETS[ev.tier].name : ev.tier} pieces can be crafted at the Anvil now, from their Ore.`);
        break;
      case 'craftRefused':
        if (!ev.ally) hud.hint(ev.why === 'boss' ? `Beat that tier's boss first: then its pieces can be crafted.` : ev.why === 'coins' ? `That takes ${ev.coins} Boss Coins (the Boss Hall).` : ev.why === 'level' ? `That set is for level ${ev.tier - 10} and up.` : ev.why === 'cube' ? `Not enough to make a ${CUBES[ev.cube] ? CUBES[ev.cube].name : 'cube'}: see what it takes on the Forge tab.` : `That takes ${ev.ore} Ore and ${Number(ev.gold).toLocaleString()} gold.`);
        break;
      case 'stashed':
        if (!ev.ally) { sfx.ui(); hud.feedText(`Put in storage: ${ev.name} (${ev.n} kept). Any of your heroes can take it out, in a town.`); refreshMenus(); }
        break;
      case 'unstashed':
        if (!ev.ally) { sfx.ui(); hud.feedText(`Taken from storage: ${ev.name}.`); refreshMenus(); }
        break;
      case 'stashFull':
        if (!ev.ally) hud.hint('The storage is full.');
        break;
      case 'cubeGot': // (14 Dec) a cube, from a field boss
        if (!ev.ally) { sfx.ui(); hud.feedText(`${ev.n > 1 ? ev.n + ' ' : 'A '}${ev.name}${ev.n > 1 ? 's' : ''}: for a piece's Potential.`); }
        break;
      case 'cubeCrafted':
        if (!ev.ally) { sfx.upgrade(); hud.feedText(`Made a ${ev.name}.`); refreshMenus(); }
        break;
      case 'sigilFound': // (14 Dec) Sigils
        if (!ev.ally) { sfx.levelUp(); hud.banner(ev.name, `Found. Each day, defeat ${SIGIL_DAILY.kills} enemies here and it grows: more Resonance, a little main stat. See it in Stats (L).`); }
        break;
      case 'sigilDaily':
        if (!ev.ally) { sfx.upgrade(); hud.banner(`${ev.name}${ev.up ? `: level ${ev.lv}` : ''}`, `Today's mission done: +${ev.gain} growth. Resonance ${ev.res}.`); }
        break;
      case 'jobTokenBought': // (14 Dec)
        if (!ev.ally) { sfx.ui(); hud.feedText(`Bought a Job Change Token (${ev.cost.toLocaleString()} gold). You have ${ev.have}.`); if (mode === 'talk') renderTalk(); }
        break;
      case 'jobTokenNeed':
        if (!ev.ally) hud.hint('A job change takes a Job Change Token: your instructor sells them.');
        break;
      case 'hidden': // (2.4.2) into the brush, or out of it (or seen striking from it)
        if (!ev.ally) {
          sfx.noise(0.32, { vol: 0.07, freq: 2600, type: 'bandpass', slide: -900, q: 1.2 }); // a rustle of leaves
          if (ev.on && !tutSeenSet().has('brush') && CONFIG.SYSTEM_TUTORIALS && lessonsOn && mode === 'play') later(500, () => { if (mode === 'play' && world && world.player && world.player.hidden) teach('brush'); }); // (2.15.2) a tutorial now (was a hint once)
        }
        break;
      case 'linkFull': // (14 Dec) Link Skills
        if (!ev.ally) hud.hint('Every link slot is in use: take one out first.');
        break;
      case 'crafted':
        sfx.levelUp();
        hud.banner('Immortal crafted', `${itemName(ev.item)} · its power fits your subclass`);
        refreshMenus();
        break;
      case 'remnantSummoned':
        sfx.slam();
        hud.banner(ev.name, 'called up by your Remnant Sigil');
        break;
      case 'altarLocked':
        hud.hint(`${ev.name}'s Remnant only answers once you have beaten it three times.`, 4);
        break;
      case 'wildsLocked':
        hud.hint(`${ev.name || 'The Shattered Wilds'} opens once The Unmade has fallen, at the top of the Starfall.`, 5);
        break;
      case 'tempo': // (1.51) the beat count by the hero's skills
        if (!ev.ally) {
          // (1.74.15) Ko Ko: "the game doesn't really explain what tempo (shows up during combat)". For your first few
          // chains it says, right under the diamonds where you are looking (a tip in the tip line would be pushed off by
          // the next one in a fight); the Help page has it for good.
          if (ev.n === 1) { settings.tempoTold = (settings.tempoTold || 0) + 1; if (settings.tempoTold <= 5) storeSettings(settings); }
          const explain = (settings.tempoTold || 0) <= 4 ? `Use different skills in a row (within ${ev.secs} s): each beat makes your skills ${Math.round(FLOW.tempoPer * 100)}% stronger, up to ${ev.max} beats` : '';
          hud.tempo(ev.n, ev.max, ev.secs, explain);
        }
        break;
      case 'tokens': // (1.46) Wish Tokens earned
        if (!ev.ally) hud.feedText(`+${ev.n} Wish Token${ev.n === 1 ? '' : 's'} (${ev.why === 'level' ? 'a tenth level' : ev.why === 'job' ? 'your Job Advancement' : 'a boss'}): ${ev.total.toLocaleString()} for the Wishing Shop, in the pause menu.`);
        break;
      case 'shopPulled':
        if (ev.ally) break;
        shopLast = ev;
        if (ev.results.some((r) => r.rarity === 'legend' || r.rarity === 'epic')) sfx.rankUp(); else sfx.ping();
        document.dispatchEvent(new CustomEvent('shop-owned'));
        if (!$('shop').classList.contains('hidden')) renderShop();
        break;
      case 'shopShort':
        if (!ev.ally) hud.hint(`A wish takes ${ev.need} Wish Tokens; you have ${ev.have}.`, 4);
        break;
      case 'arrivedSafe': // (1.45) a soft ring: safe until you act
        if (renderer.flash && renderer.ringGeo) renderer.flash(renderer.ringGeo(), { x: ev.x, z: ev.z, y: 0.12, color: 0xbfe8ff, from: 1.5, to: 1.5, dur: 2, opacity: 0.6 });
        break;
      case 'openingLocked': // (1.74.27) Bram's yard: the gate opens when the lessons are done
        hud.float(renderer, world.player.x, 2.6, world.player.z, "Not yet: Bram isn't done with you", 'word warn');
        break;
      case 'mapLocked':
        if (ev.lack) hud.hint(`${ev.name}: this hero is not strong enough yet. ${[ev.lack.level ? `Reach level ${ev.lack.level}` : '', ev.lack.cp ? `Combat Power ${ev.lack.cp.toLocaleString()} (you have ${Math.round(ev.lack.have).toLocaleString()})` : ''].filter(Boolean).join(' and ')}. Another hero's strength does not carry this one through.`, 7); // (1.45)
        else hud.hint(ev.level ? `${ev.name}: reach level ${ev.level} first (levels past 100 come from anywhere now).` : `${ev.name}: finish ${ev.quest} first.`, 5);
        break;
      case 'merchantWait':
        talkNote = `"You've been shopping with my cousin, I can tell." Come back in ${Math.ceil(ev.left / 60)} minute${ev.left > 60 ? 's' : ''}.`;
        if (mode === 'talk') renderTalk();
        break;
      case 'merchantSold':
        sfx.pickup(4);
        talkNote = ev.item ? `Bought: ${itemName(ev.item)} (${RARITIES[ev.item.rarity].name}).` : `Bought: ${ev.label}.`;
        if (mode === 'talk') renderTalk();
        refreshMenus();
        break;
      case 'ascended':
        sfx.upgrade();
        hud.banner(`${ev.name} ascends`, `${'★'.repeat(ev.stars)} · every stat +${ev.stars * 10}%`);
        refreshMenus();
        break;
      case 'glowUnlocked':
        sfx.levelUp();
        hud.rare('A new weapon glow', `${ev.name} · choose it in your Inventory (Tab)`, 'earned');
        refreshMenus();
        break;
      case 'idleNoReward':
        hud.banner('Away from the keys?', `After ${ev.secs} seconds without any input, kills give no EXP, gold or loot until you act again.`);
        break;
      case 'miscGot':
        sfx.pickup(ev.id === 'lantern' ? 1 : 4);
        hud.feedText(ev.craft ? `${MISC[ev.id] ? MISC[ev.id].name : ev.id}: ${ev.total}, enough for a piece at the Anvil.` : `Found: ${MISC[ev.id] ? MISC[ev.id].name : ev.id} (you have ${ev.total}).`); // (gear rework, stage 4) Ore says so only when there is enough to craft
        break;
      case 'streak':
        hud.feedText(`Streak ${ev.n}: +${ev.pct}% Ore on this tier until you are knocked out.`);
        break;
      case 'streakLost':
        hud.feedText(`Streak of ${ev.n} lost.`);
        break;
      case 'doomImpact':
        sfx.slam();
        break;
      case 'wardBreak':
        if ((ev.hero ?? 0) === (net ? net.pid : 0)) sfx.whiff();
        break;
      case 'dragonGuard': // (1.21.3) her dragon took a blow that would have hurt badly (or felled her)
        if ((ev.hero ?? 0) === (net ? net.pid : 0)) { sfx.parry ? sfx.parry() : sfx.whiff(); hud.feedText(`The dragon takes the blow (${(ev.amount || 0).toLocaleString('en-US')})${ev.tx != null ? ' and bites back' : ''}`); }
        break;
      case 'dragonGuardBack':
        if ((ev.hero ?? 0) === (net ? net.pid : 0) && ev.bar) hud.feedText('A bar broken: the dragon is back');
        break;
      case 'reckoning':
        sfx.slam();
        hud.float(renderer, ev.x, 3.2, ev.z, `Reckoning ×${ev.stacks}`, 'word perfect');
        break;
      case 'bossLeap':
        sfx.slam();
        break;
      case 'cacheToken':
        hud.feedText(`Bram owes you an Iron Cache (${ev.have} waiting at his forge)`); // (1.28)
        break;
      case 'renamed': // (15 Dec) the Name Change Token used (on a copy played alone; online the server's answer says it)
        if ((ev.pid ?? 0) === (net ? net.pid : 0) && !net) { renameMsg = ''; hud.banner(ev.name, 'Your name is in the rolls'); if (mode === 'talk') renderTalk(); persist(); }
        break;
      case 'ritesChain': // (2.15.0) Last Rites carries on to the next: a toll, and the count
        sfx.hit(true);
        if (!ev.ally) hud.feedText(`Last Rites: ${ev.n + 1} in a row.`);
        break;
      case 'providence': // (2.15.0) a tutorial's light (drawn by the renderer): its sound, the screen lit, its name
        if (sfx.providence) sfx.providence(); else sfx.levelUp(); // (2.15.4) its own sound
        { const fl = $('lvl-flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); }
        hud.banner('Divine Providence', 'Read in peace: nothing reaches you, and you stand still until the tutorial ends.');
        break;
      case 'levelBurst': // (15 Dec) the level-up burst: drawn by the renderer; here, its thump
        if ((ev.hero ?? 0) === (net ? net.pid : 0)) {
          sfx.noise(0.5, { vol: 0.22, freq: 180, type: 'lowpass', slide: -120, q: 0.8 });
          const fl = $('lvl-flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); // (the whole screen lights: the burst reaches all of it)
        }
        break;
      case 'realm': realmSaw(ev); break; // (2.12.0) the Test Realm's switches
      case 'levelUp': {
        if (realmOn) realmLevel(ev); // (2.12.0) the realm's record of levels
        later(400, () => jobUpgradeNews()); // (2.12.3) and a level its job's upgrades
        const unlocked = ev.unlocked.map((k) => `${world.kit[k].name} unlocked · press ${slotKey(k) || world.kit[k].key}`); // (1.33) the key it is on now
        const shards = p.skillShards || 0; // (1.28) a shard a level; five make a skill point
        const ms = nextMilestone(p), msNear = ms && !MILESTONE_AT[ev.level] && ms.level - ev.level <= 5 && ms.level - ev.level > 0; // (1.93) a milestone in sight is what the banner says
        hud.banner(`Level ${ev.level}${ev.burnt ? ' · Burning' : ''}`, unlocked[0] || (msNear ? `${ms.level - ev.level} to the level ${ms.level} milestone: ${milestoneSays(ms)}` : world.tree && world.tree() ? (world.treePoints() > 0 ? `${world.treePoints()} skill point${world.treePoints() === 1 ? '' : 's'} to spend: Skills (${slotKey('talents') || 'L'})` : 'Every skill point spent') : shards === 0 ? 'A skill point: spend it in Skills (L)' : `A skill shard · ${shards} of ${CONFIG.SKILL_SHARDS} toward the next skill point`)); // (2.5.3) the points waiting, not the old Shift tip
        sfx.levelUp();
        if (world.mode === 'explore') persist();
        if (p.skillPoints > 0) hud.hint(`You have ${p.skillPoints} unused skill point${p.skillPoints === 1 ? '' : 's'}. Open Skills (L) to learn or level a skill, or press Auto Assign to spend them all.`, 6); // (2.5.3) Ko Ko: remind players about unused skill points (it was a once-only tip about holding Shift)
        if (ev.level === TAB_LEVEL_UI.j4 && p.spec && world.tree && world.tree()) later(2600, () => jobCard('4th Job', `${SPECS[p.spec] ? SPECS[p.spec].name : ''}`.trim() || 'The 4th Job', 'Level 100: the 4th Job\'s skills open on your skill page. Learn them with your points.', 'j4')); // (2.6.3) it came with no word at all
        if ((ev.level === JOB1.level && !p.job1) || (ev.level === CONFIG.SPEC_LEVEL && !p.spec)) later(4200, () => teach('jobadv')); // (15 Dec) the first job advancement waiting: guided, once
        if (ev.level === CONFIG.SPEC_LEVEL && !p.spec) later(1800, () => hud.rare('Your Second Job is waiting', world.specNeedsTrial() ? 'Your instructor in Haven sets a trial. Pass it and you choose a subclass: its skills all at once. Elder Wren has something to tell you about it.' : 'You can choose a subclass now, with your instructor by the well in Haven, and its skills come with it.')); // (1.98) it was a hint
        else if (ev.level === ENLIGHTEN[0].level && job3Owed(p)) later(1800, () => hud.rare('Your Third Job is waiting', "X and C, the pair that chains, both at once. Hush sets the trial, in Lanternrest: Gloomcap's town.")); // (1.98)
        else if (ev.level === JOB1.level && !p.job1) later(1800, () => hud.rare('Your First Job is waiting', `Four skills at once: ${JOB1.slots.map((k) => slotKey(k) || k).join(', ').toUpperCase()}. Elder Wren knows who to see, by the well in Haven.`)); // (1.91)
        else if (p.spec && world.talentPoints() > 0 && talentPointsAt(ev.level) > talentPointsAt(ev.level - 1)) hud.feedText('Talent point earned · press L');
        talentBadge();
        break;
      }
      // (1.95) field bosses: one walks this map; one is down
      case 'fieldSpawn': {
        const F = FIELD_BOSSES[ev.id];
        if (!F) break;
        const owed = fieldWait(p, ev.id) <= 0;
        hud.rare(F.name, owed ? `${F.elder ? 'An elder waits on this map' : 'A field boss walks this map'}, at its far end (level ${ev.level}). The gold ring on your map.` : 'Back on this map. You beat it too lately for its spoils.', 'rare');
        hud.feedText(`${F.name} ${F.elder ? 'waits on' : 'walks'} ${world.map.name}: ${F.say}`);
        break;
      }
      case 'fieldDown': {
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.rare(`${ev.name} is down`, `${ev.item ? ev.item.name : ''} · ${ev.sand} Recasting Sand${ev.elder ? ' · a Wishbloom Elixir' : ''}${ev.first ? ' · counted in the region log' : ''}`);
        // (1.97) an elder, the first time: how many of the six, and the title with the last
        if (ev.elder && ev.first) hud.feedText(ev.title ? `Every elder beaten. The title ${ev.title} is yours (the emote wheel).` : `Elders beaten: ${ev.elders} of ${ev.of}. All ${ev.of}: the title Came Back Stronger.`);
        hud.feedText(`${ev.name} comes back for you once you have beaten ${ev.wait} more enemies.`);
        sfx.questDone && sfx.questDone();
        hud.setGearBadge(Inventory.upgradeCount(world));
        if (world.mode === 'explore') persist();
        break;
      }
      // (1.94) the Use tab: potions found, bought, brewed; the belt; tokens
      case 'useGot':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        if (ev.n > 0) { sfx.pickup(2); hud.feedText(`Found: ${ev.n > 1 ? `${ev.n} ` : ''}${USE[ev.id].name}${ev.n > 1 ? 's' : ''} (you carry ${ev.total}).`); hintOnce('usetab', 'A potion for your Use tab (the bag\'s second tab, TAB). Key 1 drinks a health potion and key 2 a mana potion, straight from there.', 9); }
        if (ev.lost > 0) hud.feedText(`No room in your Use tab for ${ev.lost > 1 ? `${ev.lost} ${USE[ev.id].name}s` : `a ${USE[ev.id].name}`}: it was left behind.`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'useBought':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.pickup(2);
        hud.feedText(`Bought ${ev.n} ${USE[ev.id].name}${ev.n > 1 ? 's' : ''} for ${ev.gold.toLocaleString('en-US')} gold (you carry ${ev.total}).`);
        if (world.mode === 'explore') persist();
        break;
      case 'cashGot': // (2.6.5) the Cash Shop
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.pickup(2);
        hud.feedText(`${USE[ev.id].name} added to your Use tab.`);
        if (mode === 'cashshop') renderCashShop();
        if (world.mode === 'explore') persist();
        break;
      case 'dmgSkin': // (2.12.4) a damage skin put on
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.feedText(`Damage skin: ${(DMG_SKINS.find((S) => S.id === ev.id) || {}).name || ev.id}.`);
        if (mode === 'cashshop') renderCashShop();
        if (world.mode === 'explore') persist();
        break;
      case 'cashNo':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.denied();
        hud.hint(ev.why === 'room' ? 'No room in your Use tab. Shift-click a stack there to throw it away, then try again.' : `You already have a ${USE[ev.id].name}. Use it first.`, 4);
        if (mode === 'cashshop') renderCashShop();
        break;
      case 'looksSet':
        if (mode === 'cashshop') renderCashShop();
        if (ev.voucher && (ev.hero ?? 0) === (net ? net.pid : 0)) hud.feedText('Appearance changed. Used one Appearance Voucher.');
        break;
      case 'useBrewed':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.upgrade();
        hud.feedText(`Brewed ${ev.n} ${USE[ev.id].name}${ev.n > 1 ? 's' : ''} from ${ev.herb} Wishbloom (you carry ${ev.total}). Click one in the Use tab to put it on a potion key.`);
        if (talkTo && NPCS[talkTo] && NPCS[talkTo].provisioner) renderGoods();
        if (world.mode === 'explore') persist();
        break;
      case 'useFull':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.denied();
        hud.hint(`No room in your Use tab. ${BAG.cost.use} Bag Expansion Tokens open ${BAG.per} more slots (Add slots, under the tab); Shift-click a stack throws it away.`, 6);
        break;
      case 'useDropped':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.feedText(`Thrown away: ${ev.n} ${USE[ev.id].name}${ev.n > 1 ? 's' : ''}.`);
        if (mode === 'gear') inventory.render(world);
        break;
      // (1.99) the bags as MapleStory has them: a tab grown with Bag Expansion Tokens; tokens given back; a world event's goods
      case 'bagExpanded': {
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        const tab = ev.tab === 'gear' ? 'gear tab' : 'Use tab';
        hud.rare(`${BAG.per} more slots`, `Your ${tab} holds ${ev.size} now, of ${ev.max}.`);
        hud.feedText(`${ev.cost === 1 ? 'A Bag Expansion Token' : `${ev.cost} Bag Expansion Tokens`} spent: your ${tab} holds ${ev.size} (${ev.left} token${ev.left === 1 ? '' : 's'} left).`);
        sfx.questDone && sfx.questDone();
        if (mode === 'gear') inventory.render(world);
        if (world.mode === 'explore') persist();
        break;
      }
      case 'bagMaxed':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.hint(`Every slot of your ${ev.tab === 'gear' ? 'gear tab' : 'Use tab'} is open: ${BAG.max}.`, 5);
        break;
      case 'tokenBack':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        later(2200, () => hud.rare('Your bags are bigger', `Both tabs start at ${BAG.base} slots now and grow to ${BAG.max}. ${ev.n === 1 ? 'A Bag Expansion Token is' : `${ev.n} Bag Expansion Tokens are`} in your Use tab: for the tokens you had spent, and the jobs you have taken.`));
        if (world.mode === 'explore') persist();
        break;
      case 'eventGoods':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.feedText(`From the event: ${ev.herb} Wishbloom (a provisioner brews it into elixirs) and ${ev.sand} Recasting Sand.${ev.lost > 0 ? ` No room in your Use tab for ${ev.lost} more Wishbloom.` : ''}`);
        hintOnce('wishbloom', 'Wishbloom: a herb that world events give. Any town\'s provisioner brews it into elixirs, which restore a share of your health and mana. It sits in your Use tab.', 9);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'festBar': // the festival's bar filled (or a boss beaten for the first time today)
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        if (ev.paid > 0) { sfx.pickup(1); hud.feedText(`Festival bar filled: +${ev.paid} Frostlight Lanterns (${ev.today} of ${ev.cap} from the bar today).${ev.today >= ev.cap ? ' That is all the bar gives today.' : ''}`); }
        else if (ev.boss) hud.feedText(`${ev.boss}, for the first time today: the festival bar is at ${ev.bar} of ${ev.need}.`);
        festivalButton();
        if (mode === 'festival') renderFestival();
        break;
      case 'festLimit':
        sfx.denied();
        hud.hint(`${ev.name}: you have bought all ${ev.limit} this festival has for this hero. The next event brings more.`, 6);
        break;
      case 'milestone': { // (1.93) every tenth level: its gift, said in the middle of the screen once the level's banner has gone
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        const got = [ev.item ? ev.item.name : null, `${ev.sand} Recasting Sand`, `${ev.gold.toLocaleString('en-US')} gold`, ev.ward ? 'an Anvil Ward' : null, ev.token ? 'a Bag Expansion Token' : null].filter(Boolean).join(' · ');
        const then = nextMilestone(p);
        later(2600, () => { hud.rare(`Level ${ev.level} milestone`, got); sfx.questDone && sfx.questDone(); });
        if (ev.title && TITLE_BY_ID[ev.title]) hud.feedText(`A new title: ${TITLE_BY_ID[ev.title].name}. Wear it from the emote wheel.`);
        if (then) later(7000, () => hud.hint(`Next milestone, level ${then.level}: ${milestoneSays(then)}. The Journal's Goals page keeps count.`, 8));
        hud.setGearBadge(Inventory.upgradeCount(world));
        if (world.mode === 'explore') persist();
        break;
      }
      case 'milestoneBack': // (1.93) a hero from before milestones: what its level was already past, made good once
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        later(1500, () => hud.rare('Level milestones', `Every tenth level gives a gift now. For the ${ev.n} you were already past: ${ev.sand} Recasting Sand${ev.ward ? `, ${ev.ward > 1 ? `${ev.ward} Anvil Wards` : 'an Anvil Ward'}` : ''}${ev.token ? `, ${ev.token > 1 ? `${ev.token} Bag Expansion Tokens` : 'a Bag Expansion Token'}` : ''} and ${ev.gold.toLocaleString('en-US')} gold.`));
        if (world.mode === 'explore') persist();
        break;
      case 'regionDone': { // (1.93) a region's log finished: its title, and what it pays
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        const name = ev.region === 'votum' ? 'Every region of the mountain road' : ev.region === 'farlands' ? 'Every land of the Far Lands' : REGIONS[ev.region] ? REGIONS[ev.region].name : ev.region; // (level 200) and the Far Lands'
        const got = `The title ${ev.title} · ${ev.sand} Recasting Sand · ${ev.gold.toLocaleString('en-US')} gold${ev.ward ? ` · ${ev.ward > 1 ? ev.ward + ' Anvil Wards' : 'an Anvil Ward'}` : ''}`;
        hud.rare(`${name}: log finished`, got);
        hud.feedText(`${name}: region log finished. ${got}. Wear the title from the emote wheel.`);
        sfx.questDone && sfx.questDone();
        if (world.mode === 'explore') persist();
        break;
      }
      case 'rankUp':
        if (performance.now() - (rankSfxAt || 0) > 140) sfx.rankUp(); // (0.91.1) a held rank-up: not a sound every tick
        rankSfxAt = performance.now();
        hud.flashSlot(ev.slot);
        if (mode === 'play') hud.float(renderer, p.x, 3.0, p.z, `${world.kit[ev.slot].name} rank ${ev.rank}${ev.n > 1 ? ` (+${ev.n})` : ''}`, 'word stun');
        break;
      case 'tome':
        sfx.rankUp();
        break;
      case 'potion':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.potion();
        hud.flashSlot(ev.kind === 'mp' ? 'mana' : 'potion');
        if (ev.id && ev.left === 0) hud.feedText(`That was your last ${USE[ev.id].name}.`); // (1.100)
        if (mode === 'gear') inventory.render(world);
        break;
      // (1.100) mana
      case 'noMana':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.noMana(ev.slot);
        sfx.denied && sfx.denied();
        hintOnce('nomana', 'Not enough mana. Every skill costs some; it comes back slowly in a fight and quickly out of one. Key 2 drinks a Mana Potion.', 8);
        break;
      case 'noWeapon': // (1.105.2) a skill pressed with no weapon worn
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.denied && sfx.denied();
        hud.hint('No weapon in hand: your skills wait until you wear one (Inventory, Tab). Basic attacks are bare-handed.', 5);
        break;
      case 'manaShield': // the mages' shield took part of a blow: the mana bar flashes; said once
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        hud.manaHit();
        hintOnce('manashield', 'Your Mana Shield: half of every blow is paid from your mana while you have any, never more than a tenth of it in one blow. The Passives beside your skill bar show what it is worth.', 10);
        break;
      case 'noPotion':
        if (settings.autoPot) autoPotRest = performance.now() + 15000; // (2.14.14) none to drink: Drink for me rests a while
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.denied && sfx.denied();
        hud.hint(ev.kind === 'mp' ? 'You carry no mana potions. A provisioner in any town sells them.' : 'You carry no health potions. A provisioner in any town sells them.', 5);
        break;
      case 'potionSlot':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.ui && sfx.ui();
        if (ev.id) hud.feedText(`Key ${ev.slot} drinks ${USE[ev.id].name}s now.`);
        if (mode === 'gear') inventory.render(world);
        break;
      case 'manaNew':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        later(4200, () => hud.rare('Mana', `Every skill costs mana now (the blue bar). Key 1 drinks a health potion and key 2 a mana potion, straight from your bag. For you: ${ev.hp} ${USE[ev.hpId].name}s and ${ev.mp} ${USE[ev.mpId].name}s.`));
        if (world.mode === 'explore') persist();
        break;
      case 'kinBusy':
        if ((ev.hero ?? 0) !== (net ? net.pid : 0)) break;
        sfx.denied && sfx.denied();
        hud.hint(`${bondName()} changes stance only out of a fight: ${ev.wait} more second${ev.wait === 1 ? '' : 's'}.`, 3);
        break;
      case 'pickup':
        sfx.pickup(ev.item.rarity);
        if (ev.item.rarity >= 7 && !ev.ally) music.hush(6); // (1.4.1) an Eternal: its fanfare over the music
        hud.feedItem(ev.item, ev);
        hud.setGearBadge(Inventory.upgradeCount(world));
        if (ev.upgrade && !ev.equipped) hintOnce('gear', 'You picked up an upgrade. Press TAB to open your gear.', 7);
        break;
      case 'wishstruck':
        // (1.32) the long shot came in: say so the way it deserves
        if (ev.ally) break;
        sfx.eternal();
        hud.screenFlash(0.3);
        hud.rare('Wishstruck!', `${ev.from || 'It'} left ${ev.name} behind: ${RARITIES[ev.rarity] ? RARITIES[ev.rarity].name : 'a rare'} gear, far above what falls here. Take it before you go.`, 'wish');
        hud.feedText(`✦ Wishstruck: ${ev.name}`);
        break;
      case 'eternalDrop':
        // (0.71) the tier above Immortal
        sfx.eternal(); // (0.72)
        hud.screenFlash(0.35);
        if (ev.forged) hud.rare(`Forged: ${ev.name}`, 'An Eternal piece, from Eternity Essence · wear and feed it in the Eternal tab of your Inventory (Tab)', 'essence');
        else if (ev.first) hud.rare(`${ev.boss} falls for the first time`, `+${ev.essence} Eternity Essence · food for Eternal gear, kept in the Eternal tab of your Inventory (Tab) through every rebirth, waiting for your first piece`);
        else if (ev.essence) hud.rare('Eternity Essence', `+${ev.essence} · every Eternal piece is yours: feed it to them (Tab)`, 'essence');
        else {
          // (1.4.1) a piece itself, straight to you: its fanfare
          sfx.eternalFanfare();
          music.hush(6);
          hud.banner(`An Eternal falls: ${ev.name}`, 'Soulbound, kept through every rebirth · wear and feed it in the Eternal tab of your Inventory (Tab)');
        }
        refreshMenus();
        break;
      case 'eternalFed':
        sfx.upgrade();
        if (ev.level > ev.from) hud.banner(`${ev.name} · level ${ev.level}`, `${ev.slots} passive${ev.slots > 1 ? 's' : ''} open${ev.back > 0 ? ` · ${ev.back.toFixed(1)} Essence back` : ''}`);
        else hud.feedText(`${ev.auto ? `Auto-fed ${ev.food} to ` : ''}${ev.name}${ev.auto ? '' : ` fed${ev.eaten > 1 ? ` ${ev.eaten} Immortals` : ''}`}${ev.back > 0 ? ` · ${ev.back.toFixed(1)} Essence back` : ''}`);
        if (!ev.auto) gearToast(`<b>${esc(ev.name)}</b> fed${ev.eaten > 1 ? ` ${ev.eaten} Immortals` : ''}: level ${ev.level}${ev.back > 0 ? ` · ${ev.back.toFixed(1)} Essence back` : ''}`, '#ff3d4f'); // (0.75.3) seen on the gear screen
        refreshMenus();
        break;
      case 'autoScrap':
        hud.feedText(`${ev.count} piece${ev.count > 1 ? 's' : ''} left on the ground scrapped: +${ev.scrap} scrap${ev.dust ? `, +${ev.dust} Wishdust` : ''}`); // (0.74)
        break;
      case 'vetGift':
        // (0.74) thanks for beating the Granted at their hardest
        sfx.eternal();
        hud.banner(`+${ev.essence} Eternity Essence`, `For the ${ev.beat} Granted you had already beaten at their hardest · forge or feed Eternal gear in the Eternal panel (Tab)`);
        break;
      case 'eternalShort': // (level 200) Eternal Fragments (and gold, for a level)
        hud.feedText(ev.frags ? `That needs ${ev.need} Eternal Fragments${ev.gold ? ` and ${ev.gold.toLocaleString()} gold` : ''}: the weekly bosses give them (the Boss Hall).` : `Forging needs ${ev.need} Eternity Essence.`);
        break;
      case 'hallRefused': // (level 200) the Boss Hall
        if (!ev.ally && ev.why === 'prequest') { const C = HALL_PRE[ev.id]; hud.hint(C ? `Not yet: ${NPCS[C.giver] ? NPCS[C.giver].name : 'someone'} in ${C.town} knows the way to ${C.boss}.` : 'Not yet.', 5); break; } // (2.14.0)
        if (!ev.ally) hud.hint(ev.why === 'level' ? `That boss is for level ${ev.level - 10} and up.` : ev.why === 'normalFirst' ? 'Beat it on Normal first.' : ev.why === 'cleared' ? 'Already cleared: it comes back tomorrow (weekly: next week).' : 'Go in from a town.', 4);
        break;
      case 'hallTimeUp': // (skills rework) thirty minutes ran out
        if (!ev.ally) hud.banner(`Time's up: ${ev.name}`, `The ${ev.mins} minutes ran out. You are back in town, and the boss is whole again: try again when you are ready.`);
        break;
      case 'hallCleared':
        if (!ev.ally) {
          sfx.upgrade();
          hud.banner(`${ev.name} (${DIFFS[ev.diff] ? DIFFS[ev.diff].name : ''}) cleared`, [`${ev.exp.toLocaleString()} EXP`, `${ev.gold.toLocaleString()} gold`, ...Object.entries(ev.cubes || {}).map(([id, n]) => `${n} ${CUBES[id] ? CUBES[id].name : id}`), /* (14 Dec) cubes */ `${ev.fragments} Immortal Fragments`, ev.eternal ? `${ev.eternal} Eternal Fragments` : '', ev.immortal ? `and ${ev.immortal}!` : ''].filter(Boolean).join(' · '));
        }
        break;
      case 'eternalUp':
        if (!ev.ally) { sfx.upgrade(); hud.banner(`${ev.name}: level ${ev.level}`, 'Its stats grow, and its passives with it'); if (mode === 'gear') inventory.render(world); }
        break;
      case 'eternalFull':
        hud.feedText('That Eternal is at its last level.');
        break;
      case 'bagFull':
        hud.feedText('Bag is full. Press TAB and scrap some items.');
        break;
      case 'equip':
        sfx.pickup(ev.item.rarity);
        gearToast(`Equipped ${itemName(ev.item)}`, RARITIES[ev.item.rarity] && RARITIES[ev.item.rarity].color);
        break;
      case 'discard':
        sfx.ui();
        hud.feedText(`+${ev.scrap} scrap${ev.dust ? ` · +${ev.dust} Wishdust` : ''}`);
        break;
      case 'enchanted':
        sfx.upgrade();
        hud.feedText(`Reforged ${ev.name}: ${STATS[ev.from].label} became ${formatStat(ev.to, ev.value)}.`);
        gearToast(`Reforged ${ev.name}: ${STATS[ev.from].label} became ${formatStat(ev.to, ev.value)}`);
        refreshMenus();
        break;
      case 'autoRolled': {
        // (0.81.6) the auto-roller's report, all at once
        const up = ev.lines.filter((l) => l.tier > l.fromTier);
        const best = Math.max(...ev.lines.map((l) => l.tier));
        if (ev.rolls) sfx.upgrade();
        if (ev.lines.some((l) => l.tier === 7 && l.fromTier < 7)) sfx.eternal();
        const paid = (ev.essence ? `${ev.essence} Echo Essence` : `${ev.gold.toLocaleString()} gold + ${ev.scrap.toLocaleString()} scrap`) + (ev.sand ? ` + ${ev.sand} Sand` : '');
        const why = ev.why === 'done' ? 'every chosen line is there' : ev.why === 'limit' ? 'stopped at the reroll limit' : ev.why === 'sand' ? 'stopped: out of Recasting Sand' : 'stopped: not enough to reroll again';
        const msg = `${ev.name}: ${ev.rolls} reroll${ev.rolls === 1 ? '' : 's'}${ev.rolls ? ` (${paid})` : ''}, ${why}.${up.length ? ' ' + up.map((l) => `${STATS[l.key].label} <span style="color:${RARITIES[l.tier].color}">${RARITIES[l.tier].name}</span>`).join(', ') : ''}`;
        gearToast(msg);
        hud.feedText(msg.replace(/<[^>]+>/g, ''));
        if (ev.why === 'done' && ev.rolls) hud.banner('Auto-roll done', `${ev.name}: ${ev.rolls} rerolls, best line ${RARITIES[best].name}`);
        refreshMenus();
        break;
      }
      case 'autoRollShut':
        sfx.denied();
        hud.feedText('Auto-roll opens once a class on your account has beaten the Quiet.');
        break;
      case 'rerolled': {
        sfx.upgrade();
        const tier = RARITIES[ev.tier];
        if (ev.tier === 7) {
          // (0.75.3) an Eternal-tier line, past Immortal: only on Eternal gear
          sfx.eternal();
          hud.banner(`Eternal roll · ${STATS[ev.key].label}`, `${ev.name}: ${ev.value.toLocaleString()}, the best 1% it can be`);
        }
        hud.feedText(`${ev.name}: ${STATS[ev.key].label} ${ev.from} → ${ev.value} (${tier.name} roll)`);
        gearToast(`${ev.name}: ${STATS[ev.key].label} ${ev.from} → ${ev.value} <span style="color:${tier.color}">(${tier.name} roll${ev.pity ? ', guaranteed' : ''})</span>`);
        refreshMenus();
        break;
      }
      case 'temperFail': // (1.90) a tempering pass that did not land
        sfx.denied();
        anvilSaid('no', `Failed: it stays +${ev.target - 1}.${ev.warded ? ' An Anvil Ward stopped a break.' : ''}`); // (2.5.2)
        gearToast(`${itemName(ev.item)}: the pass to +${ev.target} did not land.${ev.warded ? ` It would have broken: an Anvil Ward took the blow (${ev.wards} left).` : ''} The next try lands ${Math.round(ev.next * 100)}% of the time.`, ev.warded ? '#8fd0ff' : null);
        if (mode === 'talk') renderTalk();
        break;
      case 'temperFell': // an Eternal never breaks: it fell back to its checkpoint
        sfx.denied();
        anvilSaid('bad', `The Eternal held: it fell back to +${ev.to}.`);
        hud.banner('The Eternal held', `${itemName(ev.item)} did not break. It fell back to +${ev.to}.`);
        if (mode === 'talk') renderTalk();
        refreshMenus();
        break;
      case 'temperBreak':
        sfx.shatter();
        anvilSaid('bad', `Broken. It left an Imprint at +${ev.to} (below).`);
        hud.rare(`${ev.name} broke`, `The pass to +${ev.target} broke it. It left an Imprint at +${ev.to}${ev.stars ? ` with its ${ev.stars} star${ev.stars === 1 ? '' : 's'}` : ''}: press it onto another piece at the anvil.`);
        hud.feedText(`${ev.name} broke on the anvil and left an Imprint (+${ev.to}).`);
        if (mode === 'talk') renderTalk();
        refreshMenus();
        break;
      case 'imprintPressed':
        sfx.levelUp();
        gearToast(`${itemName(ev.item)} took the Imprint of ${ev.from}.`, RARITIES[ev.item.rarity] && RARITIES[ev.item.rarity].color);
        if (mode === 'talk') renderTalk();
        refreshMenus();
        break;
      case 'imprintNo':
        hud.hint(`That Imprint cannot go there. ${ev.why}`, 5);
        break;
      case 'needStarfire': // (gear rework)
        sfx.denied();
        hud.hint(`Rolling flames with Starfire takes ${ev.need} (you have ${ev.have}). Starfire comes from Hard bosses and the top shop.`, 7);
        break;
      case 'flamed': { // (gear rework) a piece's flames rolled again
        if (ev.ally) break;
        sfx.upgrade();
        const R = RARITIES[ev.rarity] || RARITIES[0];
        gearToast(`${ev.name}: new flames, ${R.name}${ev.rarity > ev.from ? ' (up!)' : ''}`, R.color);
        refreshMenus();
        break;
      }
      case 'needSand':
        sfx.denied();
        hud.hint(`A reroll of this piece takes ${ev.need} Recasting Sand (you have ${ev.have}). Sand comes from elites, Storied enemies, bosses, danger maps and sealed Breaches.`, 7);
        break;
      case 'upgrade':
        sfx.upgrade();
        if (ev.temper) gearToast(`${itemName(ev.item)}: tempered.`, RARITIES[ev.item.rarity] && RARITIES[ev.item.rarity].color);
        if (ev.lucky) { sfx.levelUp(); gearToast(`Lucky strike! ${itemName(ev.item)} went up twice for the price of one`, RARITIES[ev.item.rarity] && RARITIES[ev.item.rarity].color); } // (1.32)
        if (mode === 'talk') renderTalk(); // (0.75) Bram's anvil
        anvilSaid('ok', ev.lucky ? 'Lucky strike: up twice!' : `Success: +${ev.item.plus || 0}.`); // (2.5.2)
        break;
      case 'cacheOpened':
        sfx.pickup(ev.item.rarity);
        if (mode === 'town') town.showCacheResult(ev.item);
        else {
          // (0.62) opened at Bram's forge: say what came out, and keep the vault open
          if (ev.items) gearToast(`${ev.items.length} × ${CACHES[ev.tier].name}: ${ev.items.map((it) => `<span style="color:${RARITIES[it.rarity].color}">${itemName(it)}</span>`).join(', ')}`, RARITIES[ev.item.rarity].color);
          else gearToast(`${CACHES[ev.tier].name}: <span style="color:${RARITIES[ev.item.rarity].color}">${itemName(ev.item)}</span>`, RARITIES[ev.item.rarity].color);
          if (mode === 'talk') renderTalk();
        }
        break;
      case 'noUpgrades':
        sfx.denied();
        hud.feedText('Nothing in your bag beats what you are wearing');
        break;
      case 'cantEquip':
        sfx.denied();
        if (ev.level) hud.feedText(`${ev.item.name} needs level ${ev.level}`); // (gear rework)
        else if (ev.item.slot !== 'weapon') hud.feedText(`Only a ${CLASSES[ev.item.cls].name} can wear ${ev.item.name}`);
        else hud.feedText(`Only a ${CLASSES[ev.item.cls].name} can use a ${WEAPONS[ev.item.cls].type.toLowerCase()}`);
        break;
      case 'cantAfford':
        sfx.denied();
        break;
      case 'bookRead': // (2.5.2) a Mastery Book, read
        sfx.levelUp();
        hud.banner('Mastery Book read', `${ev.name}: its top is ${ev.max} now, and ${ev.levels} points wait for it in the Skills window (L).`);
        if (mode === 'talk') renderTalk();
        break;
      case 'bookNo':
        sfx.denied();
        hud.hint(`That book is for level ${ev.level} and up.`, 4);
        break;
      case 'waygate':
        if (mode === 'play') {
          sfx.ui();
          travelLook = false;
          travelStone = null;
          travelGate = null;
          setMode('travel');
        }
        break;
      case 'crossing': // (1.0) the Verge: the way down or the way up
        if (mode === 'play') {
          sfx.ui();
          travelLook = false;
          travelStone = null;
          travelGate = ev.kind;
          setMode('travel');
        }
        break;
      case 'waystone':
        if (mode === 'play') {
          sfx.ui();
          travelLook = false;
          travelStone = ev.index;
          travelGate = null; // (1.1.3) not still the Verge's crossing from before: that showed the Way Up's 'shut' page at every waystone since
          setMode('travel');
        }
        break;
      case 'warp':
        sfx.portal?.();
        hud.feedText(`To the ${ev.name.toLowerCase()}`);
        break;
      case 'discovered':
        if (ev.id !== 'town') hud.feedText(`Discovered ${ev.name}. The Waygate in Haven can take you back here.`);
        break;
      case 'mapChange':
        if (ev.from) sfx.portal(); // (2.14.20) the way through, heard
        // (2.16.0) into a boss's own room: its name and title, large, as the fight is about to begin
        if (ev.id && MAPS[ev.id] && MAPS[ev.id].bossOnly && !MAPS[ev.id].gauntlet) later(1400, () => {
          if (!world || !world.map || world.map.id !== ev.id) return;
          const b = world.enemies.find((e) => e.def.boss && !e.dead);
          if (b) hud.bossCard(b.def.name, b.def.title || '', world.player.bossBest && world.player.bossBest[b.type], bountyFor(Math.floor(Date.now() / 86400000), world.player.level, bossLevels()) === b.type && !(world.player.bounty && world.player.bounty.day === Math.floor(Date.now() / 86400000)));
        });
        { // (2.14.11) into a Boss Hall room for the first time after its road: a last word from whoever sent you
          const hid = ev.id && ev.id.startsWith('bh_') ? ev.id.slice(3) : null, C = hid && HALL_PRE[hid];
          const seen = settings.hallWord || [];
          if (C && HALL_WORD[hid] && !seen.includes(hid) && world.questState(C.quests[C.quests.length - 1].id) === 'done') {
            settings.hallWord = [...seen, hid]; storeSettings(settings);
            later(2200, () => { if (!world || !world.map || world.map.id !== ev.id) return; scenePassive = true; momentQ.push([C.giver, HALL_WORD[hid]]); if (!momentT) nextMoment(); });
          }
        }
        $('lair-pick').classList.add('hidden'); // (gear rework, stage 6) a door stone belongs to its room
        // (1.88) walked into somewhere well above you (a danger map, or a road too far along): said once on arriving
        if (world.map && !world.map.safe && world.mode === 'explore' && MAPS[world.map.id] && !MAPS[world.map.id].bossOnly && !(world.worldTier() > 1) && !MAPS[world.map.id].fromTier && !MAPS[world.map.id].lacuna && !MAPS[world.map.id].deep) {
          const over = MAPS[world.map.id].level - world.player.level;
          if (over > LEVEL_BAND.full) later(1500, () => hud.hint(`${world.map.name}: its enemies are ${over} or more levels above you. They hit much harder, your blows count for less, and they pay less EXP than enemies within ${LEVEL_BAND.full} levels of you. The way back is behind you.`, 10));
        }
        // (1.89) a place past The Unmade that is more perilous than anything this hero has beaten yet: said once each visit to the game
        if (world.map && !world.map.safe && world.mode === 'explore' && MAPS[world.map.id] && MAPS[world.map.id].fromTier && world.worldTier() <= MAX_TIER) {
          const t = mapTier(world.map.id), T = TIERS[t], id = world.map.id;
          if (T && t > world.heroReach(world.player) && !perilTold.has(id)) {
            perilTold.add(id);
            later(1500, () => hud.hint(`${world.map.name} is ${tierLabel(t)}: its enemies have ${T.hp}× the health and ${T.dmg}× the damage of the road's at level ${CONFIG.ENDGAME_LEVEL}, and pay ${T.loot}× the loot. It is the same for everyone here.`, 10));
          }
        }
        if (world.map && world.map.id === KEEP.map) applyNow({ type: 'keepClock', now: Date.now() }); // (0.81) Faith that came in while away (online, the server's clock)
        if (world.map && world.map.id === 'glade' && !world.questState('l_wake')) later(2200, () => playMoment('arrive:glade')); // (1.7) the first time through the crack
        if (world.map && world.map.id === 'palekeep' && ['active', 'ready'].includes(world.questState('l2_keep'))) later(1800, () => playMoment('arrive:palekeep')); // (1.10) the first time into the Pale Keep
        // (1.11.5) Act III's arrivals, and a boss's scene when you walk into its room with its quest in hand
        if (world.map && world.map.id === 'seam' && ['active', 'ready'].includes(world.questState('l3_through'))) later(1800, () => playMoment('arrive:seam'));
        if (world.map && world.map.id === 'lastmoment' && world.questState('l3_maelis') === 'active') later(1200, () => playMoment('arrive:lastmoment'));
        if (world.map && world.map.id === 'loosening' && ['active', 'ready'].includes(world.questState('l4_morning'))) later(1800, () => playMoment('arrive:loosening')); // (Act IV)
        if (world.map && world.map.id === 'holding' && world.questState('l4_kept') === 'active') later(1200, () => playMoment('arrive:holding'));
        for (const id of AT_BOSS) if (world.questState(id) === 'active' && bossHere(id)) later(id === 'l3_maelis' ? 5200 : 1800, () => playMoment(`${id}:start`));
        $('rift-home').classList.add('hidden'); // (0.58)
        $('ring-bank').classList.add('hidden');
        if (world.mode === 'arena') {
          // (0.59) an Echo Ring run on the server world
          renderer.setEnvironment('arena');
          renderer.reset();
          renderer.camTarget.set(p.x, 0, p.z);
          tune();
          hud.reset();
          hud.banner('The Echo Ring', world.ring ? `Here for ${RING_FOCUS[world.ring.kind].name.toLowerCase()}${world.ring.kind === 'gear' ? ` (${world.ring.slot})` : ''}` : '');
          break;
        }
        // Arrived on another exploration map: swap the scenery and forget the old map's enemies.
        // (the same map object already built only needs showing: building scenery is not free)
        if (renderer.mapRef !== world.map || renderer.mapId !== world.map.id) {
          // (1.8.5) the loading screen first, and only once it is on screen the new map is built behind it (building
          // takes a moment: before, that moment showed the old map frozen)
          const target = world.map, name = target.name;
          if (quickArrival(target)) {
            // (1.96) a map this visit has already loaded: its scenery is built now (about a tenth of a second) and
            // shown, with no screen
            warmWhy.quick++;
            renderer.setMap(target);
            if (renderer.fightWarm) renderer.fightWarm(world);
          } else {
            const rest = regionRest(target), region = rest.length ? REGIONS[regionOf(target.id)] : null;
            loading.show(region ? region.name : name, target.id); // (1.13.5) sometimes a painting of where you are going
            const finish = (others = []) => {
              if (world.map !== target) return; // moved on again meanwhile: that arrival builds its own
              renderer.setMap(target);
              renderer.reset();
              renderer.camTarget.set(world.player.x, 0, world.player.z);
              loading.title(name);
              // and until its people (and, after a region's load, every map's) can be drawn
              arrive(name, { min: 600, max: others.length ? 20000 : 15000 }) /* (1.106) was 12 and 6 s: on a slow line the screen lifted with buildings still drawn */.then(() => { if (world.map === target) warmMaps.add(target.id); });
            };
            requestAnimationFrame(() => requestAnimationFrame(() => {
              if (world.map !== target) return;
              if (rest.length) { warmWhy.region++; warmRegion(target, finish); } else { warmWhy.single++; finish(); }
            }));
          }
        } else {
          if (!renderer.exploreGroup.visible) renderer.setEnvironment('explore');
          // (1.5) people here who have not loaded yet: the loading screen until they can be drawn (not a hitch per face)
          const name = world.map.name;
          // (1.52) Ko Ko: "it still lags on entering new map. please add loading screen even when swapping 1 map": always,
          // and nothing is shown until everything on it has been drawn once behind the screen (arrive); (1.96) unless
          // this visit has already loaded it
          if (!loading.open && !quickArrival(world.map)) { const here = world.map; arrive(name, { min: 600, max: 15000 }).then(() => { if (world.map === here) warmMaps.add(here.id); }); }
        }
        renderer.reset();
        renderer.camTarget.set(p.x, 0, p.z);
        tune();
        hud.reset();
        if (flashbackNext && world.map && world.map.id === 'verge') hud.banner('A flashback', 'The Verge, the way it was the moment before you crossed. The crack hums at your back, the way it did then.');
        else hud.banner(ev.name, world.zone().sub);
        flashbackNext = false;
        hud.screenFlash(0.5);
        sfx.cast('e');
        {
          // (0.57.6) The first time in the Deep: what Ember does, measured against this Depth
          const D = DEEP.depths[(world.map && world.map.deep) || world.depthNow()];
          if (D) {
            const ember = world.ember();
            const sc = emberScale(ember, D.ember);
            hintOnce('deepEmber', `Depth ${D.numeral} asks for ${D.ember} Ember, and you have ${ember}. ${sc.one ? 'Below half of what it asks, every blow you land is 1: nothing here can be hurt by you yet.' : sc.dealt < 1 ? `Short of it, your blows land at ${Math.round(sc.dealt * 100)}% and you take more.` : 'You have enough: you fight here at full strength.'} Ember is what you let go of: every rebirth adds up to ${DEEP.emberMax}, by everything you give up, and it stays with you.`, 16);
          }
        }
        if (ev.from === 'town') hintOnce('maps', 'Each map is ten levels tougher than the last, and enemies get stronger the deeper in you go. Stand in a portal to travel on.', 9);
        else if (world.chests && world.chests.length) hintOnce('chests', 'Treasure chests lie around every map (gold dots on the minimap). Walk over one to open it: gold, potions, and the area\'s Ore for crafting gear at the Forge (gilded and radiant ones hold more). Gear itself comes from bosses, quests, crafting and shops.', 9);
        persist();
        break;
      case 'playerDown':
        caseNote('fall', ev.foe);
        sfx.defeat();
        persist();
        downFoe = ev.foe || null; downTipsFor = null; // (level 200) the grey screen (downScreen) says the rest
        break;
      case 'revived':
        hud.feedText(ev.by >= 0 && world.heroes[ev.by] && world.heroes[ev.by] !== world.cur ? 'A friend raised you. Back in the fight.' : 'Back on your feet.');
        break;
      case 'ticket':
        sfx.pickup(4);
        hud.feedText('A sliver of starglass, still warm');
        hud.float(renderer, ev.x, 2.6, ev.z, '+1 shard', 'word stun');
        break;
      case 'playerDeath':
        caseNote('fall', ev.foe);
        sfx.defeat();
        if (world.trial) {
          // A Weekly Echo run (or a replay being watched) ends here; nothing is saved to the character.
          if (trialRun && !trialRun.done) defeatTimer = setTimeout(finishTrial, 1600);
          break;
        }
        if (net && net.server) {
          // (0.59) the Ring on the server world: home to Haven in a moment, spoils and all
          hud.banner(`You fell on wave ${ev.wave}`, 'Back to Haven, with everything you gathered');
          break;
        }
        persist();
        defeatTimer = setTimeout(() => {
          $('defeat-title').textContent = `You fell on wave ${ev.wave}`;
          $('defeat-stats').innerHTML = [
            ['Parries', world.stats.parries],
            ['Perfect', world.stats.perfects],
            ['Kills', world.stats.kills],
          ]
            .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
            .join('');
          $('btn-retry').textContent = account.tickets > 0 ? `Wake it again from wave ${save.checkpoint} · 1 shard (${account.tickets} left)` : 'No starglass shards left';
          $('btn-retry').disabled = account.tickets <= 0;
          gearReturn = 'defeat';
          setMode('defeat');
        }, 1400);
        break;
    }
  }

  function drainEvents() {
    if (!world.events.length) return;
    const events = world.events;
    world.events = [];
    const me = net ? net.pid : 0;
    renderer.mePid = me; // (2.14.9) whose kills' coins fly to this hero
    for (const ev of events) {
      if (hitch.ev.length < 60) hitch.ev.push(ev.type); // (1.56) what happened this frame, for the hitch log
      if ((net || world.party) && ALLY_FX.has(ev.type) && (ev.hero ?? 0) !== me) {
        renderer.onEvent(Object.assign({}, ev, { ally: true }), world); // a friend's attack or skill: their model plays it (0.41.1)
        continue;
      }
      if ((net || world.party) && !(eventFor(ev, me) || ((!net || net.role === 'host') && ev.type === 'mapChange'))) continue; // in a party: only this player's own events, and everyone's public ones
      handleEvent(ev);
    }
  }

  // ------------------------------------------------------------- main loop
  // (0.54.10) F3: a small readout of how the game is running (frame rate, where the time goes, the
  // graphics chip), so a slow computer can be told apart from a slow game.
  const perf = { on: false, el: null, frames: 0, js: 0, worst: 0, since: 0, gpu: null };
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'F3') return;
    e.preventDefault();
    perf.on = !perf.on;
    if (!perf.el) {
      perf.el = document.createElement('div');
      perf.el.id = 'perf-meter';
      document.body.appendChild(perf.el);
      try {
        const gl = renderer.renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        perf.gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1');
      } catch (err) {
        perf.gpu = 'unknown';
      }
    }
    perf.el.classList.toggle('hidden', !perf.on);
    perf.frames = perf.js = perf.worst = 0;
    perf.since = performance.now();
  });
  /**
   * (1.56) The hitch log. Ko Ko, 9 December 2026: "still big lag spikes when entering new map ... still lag spike when
   * first enemy is killed in new map (i am always playing in the server)", after two rounds of fixes that measured
   * clean here. This workspace has no graphics card, so the game now measures itself on the player's own machine: every
   * frame longer than 50 ms while playing is written down with where its time went (the rules or the network, drawing,
   * the HUD), what the graphics card was newly asked for (shaders, meshes, pictures), how many enemy models were built in
   * it, and what happened in the game in that frame. Menu > Copy lag report puts the last 80 on the clipboard.
   */
  const hitch = { ev: [], log: [], mapAt: 0, map: '', last: null, skip: 0, tasks: [], net: 0, netN: 0, px: 0, bufs: 0 };
  // (1.58) The first report showed long frames in which the game's own frame code took 10 ms: the time went somewhere
  // else. So the log now also says: how long the page was busy OUTSIDE the frame (the browser's own long-task record:
  // a model being unpacked, a big message from the server), how long server messages took to read, and how much was
  // sent to the graphics card (pixels of pictures, mesh buffers). A long frame with none of these is the graphics card
  // itself catching up.
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { hitch.tasks.push([e.startTime, e.duration]); if (hitch.tasks.length > 60) hitch.tasks.shift(); } }).observe({ entryTypes: ['longtask'] }); } catch { /* not in this browser */ }
  try {
    const G = renderer.renderer.getContext();
    const size = (a, at) => { const src = a[a.length - 1]; if (typeof a[at] === 'number' && typeof a[at + 1] === 'number' && a.length >= 9) return a[at] * a[at + 1]; return src && src.width ? src.width * src.height : 0; };
    { const o = G.texImage2D.bind(G); G.texImage2D = (...a) => { hitch.px += size(a, 3); return o(...a); }; }
    { const o = G.texSubImage2D.bind(G); G.texSubImage2D = (...a) => { hitch.px += size(a, 4); return o(...a); }; }
    { const o = G.texStorage2D.bind(G); G.texStorage2D = (...a) => { hitch.px += (a[3] | 0) * (a[4] | 0); return o(...a); }; }
    { const o = G.bufferData.bind(G); G.bufferData = (...a) => { hitch.bufs++; return o(...a); }; }
  } catch { /* a lost context */ }
  const gpuName = () => { try { const gl = renderer.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1'); } catch { return 'unknown'; } };
  function hitchTick(now, frameMs, seg, newViews) {
    const info = renderer.renderer.info, snap = { p: (info.programs || []).length, g: info.memory.geometries, t: info.memory.textures };
    const mapId = world ? (world.mode === 'arena' ? 'ring' : world.map ? world.map.id : '') : '';
    if (mapId !== hitch.map) { hitch.map = mapId; hitch.mapAt = now; }
    const prev = hitch.last; hitch.last = snap;
    if (document.hidden || mode !== 'play') { hitch.skip = 3; return; }
    if (hitch.skip > 0) { hitch.skip--; return; } // (the first frames back from a menu or another tab are not the game's)
    if (frameMs < 50 || !prev) return;
    const r1 = (x) => Math.round(x * 10) / 10, counts = {};
    for (const t of hitch.ev) counts[t] = (counts[t] || 0) + 1;
    const t1 = performance.now(), t0 = t1 - frameMs - 20; let busy = 0; for (const [st, du] of hitch.tasks) if (st + du > t0 && st < t1) busy += du;
    hitch.log.push({ at: new Date().toISOString().slice(11, 19), map: mapId, since: r1((now - hitch.mapAt) / 1000), ms: Math.round(frameMs), sim: r1(seg.sim), draw: r1(seg.draw), hud: r1(seg.hud), other: r1(seg.pre + seg.aim + seg.rest), loading: loading.open ? 1 : 0,
      busy: Math.round(busy), net: r1(hitch.net), netN: hitch.netN, mpx: r1(hitch.px / 1e6), bufs: hitch.bufs, models: (window.__modelMs || []).slice(hitch.modelsSeen || 0).map((x) => `${x[0]}:${x[1]}ms`).join(','),
      newShaders: snap.p - prev.p, newMeshes: snap.g - prev.g, newPictures: snap.t - prev.t, newModels: newViews, enemies: world.enemies ? world.enemies.filter((e) => !e.dead).length : 0, online: net ? (net.server ? 'server' : net.role) : 'no',
      events: Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => (v > 1 ? `${k}x${v}` : k)).join(' ') });
    if (hitch.log.length > 80) hitch.log.shift();
  }
  function hitchFrameEnd() { hitch.net = 0; hitch.netN = 0; hitch.px = 0; hitch.bufs = 0; hitch.modelsSeen = (window.__modelMs || []).length; }
  function lagReport() {
    const head = `Afterwish ${typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'dev'} · ${perf.gpu || gpuName()} · graphics ${GFX_NAMES[gfx.level] || gfx.level} · ${renderer.renderer.domElement.width}x${renderer.renderer.domElement.height} · ${hitch.log.length} long frames (over 50 ms) since the page opened`;
    return head + '\n' + hitch.log.map((h) => `${h.at} ${h.map} +${h.since}s  ${h.ms}ms  [rules/net ${h.sim} draw ${h.draw} hud ${h.hud} other ${h.other}]${h.loading ? ' (loading screen up)' : ''}  new: shaders ${h.newShaders} meshes ${h.newMeshes} pictures ${h.newPictures} models ${h.newModels}  sent: ${h.mpx} Mpx, ${h.bufs} buffers  busy outside the frame ${h.busy}ms  server msgs ${h.netN} (${h.net}ms)${h.models ? '  unpacked: ' + h.models : ''}  enemies ${h.enemies} ${h.online}  ${h.events}`).join('\n');
  }
  { const b = $('btn-lag-report'); if (b) b.addEventListener('click', async () => { const text = lagReport(); let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = false; } const st = $('lag-report-note'); if (st) { st.hidden = false; st.textContent = ok ? `Copied ${hitch.log.length} long frames. Paste them to Claude.` : 'Could not reach the clipboard: select the text below and copy it.'; } const ta = $('lag-report-text'); if (ta) { ta.hidden = ok; ta.value = text; if (!ok) ta.select(); } }); }

  function perfTick(now, frameMs, jsMs) {
    if (!perf.on) return;
    perf.frames++;
    perf.js += jsMs;
    perf.worst = Math.max(perf.worst, frameMs);
    if (now - perf.since < 500) return;
    const secs = (now - perf.since) / 1000;
    const info = renderer.renderer.info.render;
    perf.el.textContent = `${Math.round(perf.frames / secs)} fps · worst frame ${Math.round(perf.worst)} ms · game code ${(perf.js / perf.frames).toFixed(1)} ms a frame\n` +
      `graphics ${GFX_NAMES[gfx.level] || gfx.level}${settings.graphics === 'auto' ? ' (auto)' : ''} · ${renderer.renderer.getPixelRatio().toFixed(2)}x · ${renderer.renderer.domElement.width}×${renderer.renderer.domElement.height} · ${info.calls} draws, ${Math.round(info.triangles / 1000)}k triangles\n` +
      `${perf.gpu}${softGPU ? ' (SOFTWARE: no graphics card)' : ''} · ${world.enemies ? world.enemies.filter((e) => !e.dead).length : 0} enemies · version ${typeof __VERSION__ !== 'undefined' ? __VERSION__ : ''}` +
      (net && net.role === 'client' ? `\n${netLine()}` : '');
    perf.frames = perf.js = perf.worst = 0;
    perf.since = now;
  }

  /**
   * (0.55.1) For F3 when joined to someone: the round trip, how often updates come, and roughly how
   * long a click takes to show (half the round trip there, a step, the wait for an update, half back,
   * then the cushion and the glide on this screen).
   */
  function netLine() {
    const gapMs = Math.max(16, (net.gapTicks || 3) * CONFIG.TICK * 1000);
    const ping = net.ping || 0;
    const click = ping + CONFIG.TICK * 500 + gapMs / 2 + (net.cushion || 1) * gapMs + gapMs / 2;
    return `${net.netPing != null ? `network ${Math.round(net.netPing)} ms (±${Math.round(net.netJitter || 0)}) · ` : ''}ping ${Math.round(ping)} ms · ${Math.round(1000 / gapMs)} updates a second · a click shows after about ${Math.round(click)} ms · jitter ${Math.round(net.jitter || 0)} ms${net.relay ? ' · via relay' : ''}`;
  }

  let moodT = 0;
  let walkChip = null;
  let festTick = 0;
  /**
   * (1.74.30) Ko Ko: "UI overlap. Please make sure there is never any UI overlap in the game." What floats over the
   * bottom of the screen (the opening's tip and Bram's line, a prompt, a hint, the combo, the feed) is set, ten times a
   * second, just clear of whatever of the HUD is under it (the skill bar with an event's Surge bar or Dimension Step's
   * line over it, the hero box, the buttons), each above the one before it, never on top of another. Sizes come from
   * the page as drawn, so Interface size, Text size and any zoom are allowed for.
   */
  let laidAt = 0;
  function layoutOverlays(now) {
    if (now - laidAt < 100) return;
    laidAt = now;
    const H = window.innerHeight;
    const shown = (el) => el && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    const hudRects = [];
    for (const sel of ['#ability-wrap', '#hero-box', '#hud-buttons', '#purse', '#abilities', '#surge-bar', '#limit-bar', '#sp-note', '#bar-side']) {
      const el = document.querySelector(sel);
      if (shown(el)) hudRects.push(el.getBoundingClientRect());
    }
    const clearFor = (r) => { let c = 0; for (const h of hudRects) if (h.right > r.left - 6 && h.left < r.right + 6) c = Math.max(c, H - h.top); return c; };
    const place = (el, bottomPx) => { const z = parseFloat(getComputedStyle(el).zoom) || 1; const v = Math.round(bottomPx / z) + 'px'; if (el.style.bottom !== v) el.style.bottom = v; };
    let y = 0;
    for (const sel of ['#opening .op-tip', '#opening .op-say', '#prompt', '#hint', '#combo']) {
      const el = document.querySelector(sel);
      if (!shown(el)) {
        // (1.81.2) Ko Ko: "bram message keeps moving as the tips appears or disappears which is hard to read". While the
        // opening runs, the tip's place is kept for it whether it is up or not, so Bram's line above it never moves
        if (sel === '#opening .op-tip' && document.body.classList.contains('op-on')) {
          const say = document.querySelector('#opening .op-say');
          const r = say && shown(say) ? say.getBoundingClientRect() : { left: window.innerWidth / 2 - 300, right: window.innerWidth / 2 + 300 };
          y = Math.max(y, clearFor(r) + 10) + (layoutOverlays.tipH || 64) + 8;
        }
        continue;
      }
      const r = el.getBoundingClientRect();
      let col = r;
      if (sel === '#opening .op-tip') {
        layoutOverlays.tipH = Math.max(layoutOverlays.tipH || 64, Math.round(r.height)); // (the tallest it has been)
        // (1.81.2) cleared for the wider of the two (Bram's line over it), as when it is down: the same place either way
        const say = document.querySelector('#opening .op-say');
        if (say && shown(say)) { const q = say.getBoundingClientRect(); col = { left: Math.min(r.left, q.left), right: Math.max(r.right, q.right) }; }
      }
      const at = Math.max(y, clearFor(col) + 10);
      place(el, at);
      y = at + (sel === '#opening .op-tip' ? Math.max(r.height, layoutOverlays.tipH || 64) : r.height) + 8;
    }
    const feed = $('feed');
    if (feed) place(feed, clearFor(feed.getBoundingClientRect()) + 10);
    // (1.103.1) the top of the screen, in the middle: under the map's name (and the boss's bar when there is one) comes
    // the rare banner while it is up, and under that the rare-spawn steps: each below the last, none over another
    {
      const top = $('top');
      let ty = (shown(top) ? top.getBoundingClientRect().bottom : 48) + 8;
      const bn = $('banner');
      const setTop = (el, v) => { const z = parseFloat(getComputedStyle(el).zoom) || 1; const px = Math.round(v / z) + 'px'; if (el.style.top !== px) el.style.top = px; };
      if (bn && bn.classList.contains('rare') && bn.classList.contains('show') && hud.rareUntil > performance.now()) { setTop(bn, ty); ty += bn.getBoundingClientRect().height + 8; }
      else if (bn && !bn.classList.contains('rare') && bn.style.top) bn.style.top = '';
      const tp = $('trove-prompt');
      if (tp && tp.classList.contains('on')) setTop(tp, Math.max(ty, 96));
    }
    // the right-hand column under the minimap: the room's badge, the Guide switch, the quest list, each under the last
    // (the Guide switch sat over the minimap's round bottom)
    const mm = $('minimap');
    if (shown(mm)) {
      let ty = mm.getBoundingClientRect().bottom + 6;
      for (const sel of ['#room-badge', '#guide-switch', '#quest-track']) {
        const el = document.querySelector(sel);
        if (!shown(el) || getComputedStyle(el).position !== 'fixed') continue;
        const z = parseFloat(getComputedStyle(el).zoom) || 1, v = Math.round(ty / z) + 'px';
        if (el.style.top !== v) el.style.top = v;
        if (sel === '#quest-track') { const r = el.getBoundingClientRect(), mh = Math.max(80, Math.round((H - ty - clearFor(r) - 12) / z)) + 'px'; if (el.style.maxHeight !== mh) el.style.maxHeight = mh; }
        ty += el.getBoundingClientRect().height + 6;
      }
    }
  }
  /**
   * (level 200) Knocked out: the world goes grey, a minute counts down, and a friend who stands over you raises you
   * (CONFIG.REVIVE); Return takes you to town at once. Below it, what would make the hero stronger, from their own state.
   */
  let downEl = null, downFoe = null, downTipsFor = null;
  function strongerTips() {
    const p = world.player, t = [];
    const foeQ = downFoe && QUEST_IDS.find((id) => QUESTS[id].goal && QUESTS[id].goal.boss === downFoe && BOSS_CP[id]);
    if (foeQ) {
      const cp = measureCp();
      if (cp && cp < BOSS_CP[foeQ]) t.push(`${ENEMIES[downFoe] ? ENEMIES[downFoe].name : 'This boss'} asks for about <b>${fmtCp(BOSS_CP[foeQ])}</b> Combat Power; you have <b>${fmtCp(cp)}</b>.`);
    }
    if (p.ap && p.ap.free > 0) t.push(`You have <b>${p.ap.free}</b> Ability Points to place (Stats).`);
    const hy = p.level > CONFIG.ENDGAME_LEVEL ? hyperFree(p.level, p.hyper) : 0;
    if (hy > 0) t.push(`You have <b>${hy}</b> Hyper Stat points to spend.`);
    if (p.spec && world.talentPoints() > 0) t.push('You have skill points to spend.');
    const worn = Object.values(p.equipped || {}).filter(Boolean);
    const low = worn.length ? Math.min(...worn.map((it) => it.plus || 0)) : 0;
    if (worn.length < 5) t.push('Fill every gear slot: an empty one is a lot of power missing.');
    else if (low < 10) t.push(`Upgrade your gear: your weakest piece is <b>+${low}</b>.`);
    if (p.level >= CONFIG.ENDGAME_LEVEL) t.push('The Boss Hall (<b>K</b>) gives Immortal Fragments every day, Eternal Fragments every week.');
    else t.push('A level or two more, or a friend at your side, makes a big difference.');
    return t.slice(0, 3);
  }
  function fmtCp(n) { return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)); }
  function downScreen() {
    const p = world && world.player;
    const on = !!(mode === 'play' && p && p.dead && world.mode === 'explore' && !world.trial);
    document.body.classList.toggle('is-down', on);
    if (!on) { if (downEl) downEl.classList.add('hidden'); downTipsFor = null; return; }
    if (!downEl) {
      downEl = document.createElement('div');
      downEl.id = 'down-screen';
      downEl.innerHTML = '<div class="ds-card"><h2>Knocked out</h2><p class="ds-sub"></p><p class="ds-time"></p><ul class="ds-tips"></ul><button type="button" class="ds-go">Return to town</button></div>';
      downEl.querySelector('.ds-go').addEventListener('click', () => applyNow({ type: 'wakeTown' }));
      document.body.appendChild(downEl);
    }
    downEl.classList.remove('hidden');
    const friends = world.mates ? world.mates(world.cur).filter((h) => h !== world.cur && !h.player.dead).length : 0;
    const raising = (p.reviveT || 0) > 0;
    downEl.querySelector('.ds-sub').textContent = raising ? 'A friend is raising you...' : friends ? 'A friend who stands over you can raise you.' : 'Rest a moment, or go back to town now.';
    downEl.querySelector('.ds-time').textContent = `Back in town in ${Math.max(0, Math.ceil(world.respawnT || 0))} s`;
    if (downTipsFor !== p) { downTipsFor = p; downEl.querySelector('.ds-tips').innerHTML = strongerTips().map((x) => `<li>${x}</li>`).join(''); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    layoutOverlays(now);
    downScreen();
    const jsStart = performance.now();
    if (world) world.festForce = festForce; // (1.9.4) ?fest=1 shows the festival whatever the date (for testing)
    renderer.festForce = festForce;
    if (now - festTick > 1000) {
      festTick = now;
      festivalButton();
    }
    // (1.4.2) walking stays on (Ctrl or Caps Lock, easy to hit by accident): a small chip says how to run again
    {
      const on = mode === 'play' && !!(world && world.player && world.player.walkPace);
      // (1.20) a card at the side, larger, that stays as long as you walk (and a click on it runs again)
      if (on && !walkChip) {
        walkChip = document.createElement('div');
        walkChip.id = 'walkchip';
        walkChip.className = 'pop';
        walkChip.title = 'Click to run again';
        walkChip.innerHTML = '<span class="wc-ic">🚶</span><span><em>Walking</em>Press <b>Ctrl</b> or <b>Caps Lock</b> to run again</span>';
        walkChip.addEventListener('click', () => { if (world && world.player && world.player.walkPace) world.command({ type: 'walkPace', on: false }); });
        document.body.appendChild(walkChip);
      }
      if (walkChip) {
        if (on && walkChip.style.display === 'none') { walkChip.classList.remove('pop'); void walkChip.offsetWidth; walkChip.classList.add('pop'); }
        walkChip.style.display = on ? '' : 'none';
      }
    }
    const rawDt = Math.max(0, (now - last) / 1000);
    if (rawDt > 0 && rawDt < 1) fbFps = fbFps * 0.97 + (1 / rawDt) * 0.03; // (1.86)
    if ((moodT -= rawDt) <= 0) {
      moodT = 0.5;
      musicMood(); // (0.72)
    }
    const dt = Math.min(0.1, rawDt);
    last = now;
    if (settings.graphics === 'auto' && gfx.drops < 3 && mode === 'play' && !document.hidden && rawDt < 3) {
      // (frames up to 3 s long still count: a very slow machine must step down too; longer is a tab switch)
      // Auto graphics: after a few seconds of play, average the frame rate over six seconds.
      if (gfx.warm > 0) gfx.warm -= rawDt;
      else {
        gfx.t += rawDt;
        gfx.frames++;
        if (gfx.t >= 6) {
          const fps = gfx.frames / gfx.t;
          gfx.t = gfx.frames = 0;
          if (fps < 45 && gfx.level !== 'lowest') {
            gfx.level = GFX_STEPS[Math.min(GFX_STEPS.length - 1, GFX_STEPS.indexOf(gfx.level) + 1)];
            gfx.drops++;
            gfx.warm = 3;
            renderer.setQuality(gfx.level); document.body.dataset.gfx = gfx.level; // (1.11.8) the page follows the graphics level (CSS)
            hud.hint(`Graphics stepped down to ${GFX_NAMES[gfx.level]} for a smoother game (${Math.round(fps)} frames a second). Change it any time in the Menu.`, 6);
          } else gfx.drops = 3; // fast enough: stop checking
        }
      }
    }
    if (opening.active) opening.tick(dt); // (1.73)
    if (sceneOn) sceneTick(dt); // (14 Dec) a story scene's walk to the speaker
    wrenCallTick(dt); // (14 Dec) after the opening, Wren's call
    lessonTick(); // (2.6.3) the first minutes' lessons
    nudgeTick(); // (2.6.9) and the nudges: a glow where to click, to get stronger
    troveFrame(performance.now()); // (1.74) the collection button and prompt
    expLogFrame(performance.now()); // (2.14.0) EXP gained, as a line in the corner
    stepFrame(performance.now()); // (2.14.0) the hero's own footsteps
    autoPotFrame(performance.now()); // (2.14.14) Drink for me
    if (world) sfx.heroCls = world.cls; // (2.15.4) each class's own hit sounds
    if (autoWalk && autoWalk.last && !guideWalkOn() && autoWalk.endAt && world && world.player && Math.hypot(world.player.x - autoWalk.endAt.x, world.player.z - autoWalk.endAt.z) < autoWalk.endAt.r + 1.5) stopAutoWalk('You are there.');
    autoWalkFrame(performance.now()); // (2.14.6) Walk there
    if (guideWalkOn()) {
      // (2.14.0) the guided walk: the banner says where to, and a hero that has stood still a second and a half (caught on
      // a corner, a pushed crowd) is sent on again, so it never just stops
      const p = world.player, g = guideWalk;
      const moved = Math.hypot(p.x - g.lastX, p.z - g.lastZ) > 0.15;
      g.lastX = p.x; g.lastZ = p.z;
      g.still = moved ? 0 : g.still + 1;
      if (g.still > 90) { g.still = 0; if (g.point) world.command({ type: 'move', x: g.x, z: g.z }); else { const o = world.interactables().find((x) => x.id === g.id); if (o) { const keep = g; actions.walkToInteract(o); guideWalk = keep; } } }
      guideBanner(g.name);
    }
    if (pendingTalk) {
      // Walking to someone you right-clicked: open the conversation when they are in reach.
      // (0.80.2) the thing you clicked, once it is in reach, even when someone else is standing nearer
      // (the Wishes board beside Maren took a second click)
      const p = world.player;
      const want = mode === 'play' ? world.interactables().find((o) => o.id === pendingTalk.id) : null;
      const inReach = want && Math.hypot(p.x - want.x, p.z - want.z) - want.r <= (want.reach ?? CONFIG.INTERACT_RANGE);
      if (mode !== 'play' || now > pendingTalk.until || p.dead) pendingTalk = null;
      else if (inReach) actions.interact(want);
    }
    if (mode === 'play' && world.mode === 'explore' && ((frameNo = (frameNo + 1) % 6) === 0)) {
      canvas.classList.toggle('hover-talk', !!(renderer.pickPet && renderer.pickPet(input.mouse.x, input.mouse.y)) || !!input.thing /* (1.74.29) the same pick the click makes */);
    }

    const tPre = performance.now(); hitch.ev.length = 0; // (1.56)
    let alpha = Math.min(1, acc / CONFIG.TICK);
    if (net && net.role === 'client') {
      // A joiner never runs the rules: it shows what the host sends, gliding between updates.
      playSnapshots(now);
      drainEvents();
      if (mode === 'play' && world.mode === 'arena' && world.offer && !world.gameOver && now >= offerAt && !autoAugment()) setMode('augment'); // (0.59) the Ring online
      alpha = Math.min(1, (now - net.snapAt) / net.snapGap);
      world.player.predicted = smoothPrediction(predictedOffset(alpha), dt);
    } else if (net && mode !== 'title' && mode !== 'mp') {
      hostAdvance(dt);
      alpha = Math.min(1, acc / CONFIG.TICK);
    } else if (mode === 'watch' && watching) {
      stepWatch(dt);
      alpha = Math.min(1, acc / CONFIG.TICK);
    } else if (mode === 'play') {
      if (trialRun && !trialRun.done && trialFinished(world) && !world.gameOver) {
        finishTrial(); // last floor, or out of time
      } else if (world.offer && !world.gameOver && now >= offerAt) {
        if (!autoAugment()) setMode('augment');
      } else if (freeze > 0) {
        freeze -= dt;
      } else if (loading.open && world.mode === 'explore') {
        acc = 0; // (2.15.4) Ko Ko: "before the player can see the map ... auto attack still goes off and kills mob in the background". The world waits behind the loading screen
      } else {
        // The simulation always advances in fixed steps, whatever the frame rate.
        acc += dt;
        let steps = 0;
        while (acc >= CONFIG.TICK && steps < 6) {
          world.step(CONFIG.TICK);
          acc -= CONFIG.TICK;
          steps++;
          drainEvents();
          if (freeze > 0) break;
        }
        if (steps >= 6) acc = 0; // fell too far behind (tab was in the background)
      }
    }

    const tSim = performance.now(); // (1.56)
    caseScan(now);
    input.update(now);
    if (!net && mode === 'play') alpha = Math.min(1, acc / CONFIG.TICK);
    // (0.61.2) a held skill shot: where it would go, on the ground and on the minimap
    let aim = null;
    if (input.held && mode === 'play' && world && world.player) {
      const g = input.ground();
      if (g && !input.held.preview) aim = aimPreview(world, input.held.slot, g.x, g.z);
    }
    // (1.16.18) a Wyrmshot being drawn: its whole line, and who it will go through
    if (!aim && mode === 'play' && world && world.player && world.player.hold && world.kit && world.kit[world.player.hold.slot] && world.kit[world.player.hold.slot].type === 'wyrmshot') {
      const g = input.ground();
      if (g) aim = aimPreview(world, world.player.hold.slot, g.x, g.z);
    }
    renderer.aim = aim && !(input.held && input.held.preview) ? aim : null;
    hud.aim = aim && !(input.held && input.held.preview) ? aim : null;
    // (0.99.4) any other skill held: its range and the ground it will cover
    if (world) world.selfPid = net ? net.pid : null; // (1.4.5) who "you" are in what the server sends (aim.js)
    if (world) world.champs = net && net.champs ? net.champs : null; // (1.9.35) who wears the Nightmare Champion's look
    let sk = null;
    if (input.held && input.held.preview && mode === 'play' && world && world.player) {
      const g = input.held.shoulder ? input.shoulderAim(input.held.slot, world) : input.ground();
      const hp = renderer.hero && renderer.hero.group ? renderer.hero.group.position : world.player;
      if (g) { const [ax, az] = aimedAt(input.held.slot, g); sk = skillPreview(world, input.held.slot, ax, az, hp.x, hp.z); } // (1.73) where it will really go
    } else if (mode === 'play' && world && world.player && world.player.form && world.kit && world.kit.q && world.kit.q.sweet && !world.player.dead) {
      // (1.16.2) a skill with a sweet spot (Dawnbreaker): always shown while its form is up, toward the cursor
      const g = input.ground();
      const hp = renderer.hero && renderer.hero.group ? renderer.hero.group.position : world.player;
      if (g) { const [ax, az] = aimedAt('q', g); sk = skillPreview(world, 'q', ax, az, hp.x, hp.z); }
      if (sk) sk.ambient = true;
    }
    renderer.skillAim = sk;
    renderer.camFocus = sk && sk.shape === 'swap' && !(renderer.shoulder && renderer.shoulder.k > 0.5) ? { x: sk.tx, z: sk.tz } : null; // (1.4.1)
    // (0.62) Auto-start: once the floor is cleared (and any augment picked), start the next wave. Never past a
    // boss's spoils: taking them home or pushing on stays your call.
    if (autoWaveAt && now >= autoWaveAt && mode === 'play' && world.mode === 'arena' && world.wave) {
      if (world.wave.phase !== 'intermission') autoWaveAt = 0;
      else if (!world.offer && !(world.ring && world.ring.hold)) {
        autoWaveAt = 0;
        applyNow({ type: 'nextWave' });
      }
    }
    shoulderFrame();
    trailFrame(now);
    renderer.crackOpen = !!(world.map && world.map.id === 'verge' && world.lacunaOpen && world.lacunaOpen()); // (1.5) (2.17.0) lacunaOpen
    const tDraw0 = performance.now(), views0 = renderer.views ? renderer.views.size : 0; // (1.56)
    renderer.loadingUp = loading.open; // (1.56) behind the loading screen everything is built at once; in play, a few a frame
    unpackGate.rush = loading.open; // (1.58) and models are unpacked as fast as they come; in play, one a frame
    if (loading.open) preloadGate.shownAt = performance.now(); // (2.5.3) ahead-of-need loading keeps clear of the first seconds after it
    cine.frame(world, dt); // (1.83) the camera's lean and breath in a boss fight, before the picture is drawn
    if (!MENU_SCREENS.has(mode)) renderer.render(world, alpha, dt); // (2.3.1) nothing behind the menus
    const tDraw1 = performance.now();
    hud.update(world, renderer, dt);
    const tHud = performance.now();
    voiceFrame(now); // (0.99) chatter as you pass, a hurt hero's cry
    if (world && world.map && world.map.id === KEEP.map && now >= keepClockAt) {
      keepClockAt = now + 60000; // (0.82.1) the works pay while you are in the keep too, a minute at a time
      applyNow({ type: 'keepClock', now: Date.now() });
    }
    // (15 Dec) a hero still called by its class, in Haven: where its Name Change Token is used (once a browser)
    if (world && world.mode === 'explore' && world.player && world.player.renameTok > 0 && !world.player.charName && world.map && world.map.id === 'town' && mode === 'play') hintOnce('renameTok', 'You have a Name Change Token: this hero is still called by its class. Ines, Keeper of the Rolls (here in Haven), writes a name of its own, once.', 10);
    if (now >= cpCheckAt && world && !world.trial && world.player && world.player.stats) {
      // (0.61.1) keep the Combat Power the next gear change is measured against up to date
      cpCheckAt = now + 2000;
      cpSeen = measureCp();
    }
    perfTick(now, rawDt * 1000, performance.now() - jsStart);
    hitchTick(now, rawDt * 1000, { pre: tPre - jsStart, sim: tSim - tPre, aim: tDraw0 - tSim, draw: tDraw1 - tDraw0, hud: tHud - tDraw1, rest: performance.now() - tHud }, (renderer.views ? renderer.views.size : 0) - views0);
    hitchFrameEnd();
  }

  // Handy in the browser console while developing: game.world.player etc.
  renderer.onPerfectCue = (stage = 1) => { const f = 1568 * Math.pow(1.19, stage - 1); sfx.tone(f, 0.2, { type: 'triangle', vol: 0.12 }); sfx.tone(f * 1.5, 0.24, { type: 'sine', vol: 0.08, delay: 0.03 }); if (stage >= 5) sfx.tone(f * 2, 0.4, { type: 'sine', vol: 0.08, delay: 0.06 }); }; // (1.16.19) each Wyrmshot stage reached: a chime, higher each stage (let go now: Perfect)
  window.game = {
    arrive: (spec, x, z) => troveArrive(renderer.vfx, { spec, x, z, secs: 3 }, (k) => { renderer.shake = Math.max(renderer.shake || 0, k); }), // (2.15.2) for the look checks
    get hud() {
      return hud; // (1.74.30) for the layout checks
    },
    get rankings() { return rankings; }, // (2.20.0) for the layout checks
    get world() {
      return world;
    },
    get input() {
      return input;
    },
    get net() {
      return net;
    },
    get mode() {
      return mode;
    },
    renderer,
    get warm() { return { maps: [...warmMaps], why: { ...warmWhy } }; }, // (1.96) for tests: which maps are loaded, and how arrivals went
    opening, // (1.73) for tests: its step
    sfx, // (0.93) for tests
    act: (c) => applyNow(c), // (0.61.1) a command as the game's own buttons send it (tests, the console)
    guideWalk: (id) => { const o = world.interactables().find((x) => x.id === id); if (o) startGuideWalk(o); return !!o; }, // (2.14.0) for tests: a tutorial's walk
    get guiding() { return guideWalkOn(); },
    bossHall: () => showBossHall(), // (2.14.0) for tests
    talk: (id) => { talkTo = id; talkNote = ''; setMode('talk'); }, // (0.62) open someone's panel (tests)
    panel: (m) => setMode(m), // (0.64) open a window by its mode (tests): 'travel', 'play', ...
    maps: MAP_IDS, // (1.1.4) every map (the menu bot)
    startRun,
    enterTown,
    startExplore,
    selectClass,
    music,
    Music,
    account,
    CONFIG,
    loadStats, // (1.106) for the loading check (test/loadscreen.py)
    pictures: () => picturesPending(),
    quickMake: () => { makeChar(specsFor(settings.cls)[0], 'Tester'); if (mode === 'chars') startExplore(); }, // (15 Dec) for tests: a character, as the creation page makes one, and Start
    // (2.20.0) for filming and checks, never on the live site: a Test Realm hero of any class, subclass, level and gear,
    // set down on a map ({ cls, spec, level, gear: 'typical' | 'fit', story }, { map, cmd })
    realmMake: (pick, at) => { if (!LIVE_SITE) realmMake(pick, at ? { id: 'film', name: 'Filming', look: '', has: ['q', null], map: at.map, cmd: at.cmd } : null); },
    charMake: (sp, name) => makeChar(sp, name), // (2.3) for tests: a character made, as the creation page makes one
    openMp: () => openMp(), // (2.3) for tests: the online window itself (the server's own checks join through it)
    get tutor() { return { active: tutor.active, step: tutor.step }; }, // (2.4) for tests: the guide playing, and its step
    teach: (id, force) => teach(id, force), // (2.4) for tests
    get stage() { return charStage.state(); }, // (2.3) for tests: the select screen's models
    stageBone: (key, name) => charStage.bone(key, name), // (15 Dec) for tests: a bone's turn, to catch a twitch
    stageSlow: (v) => { charStage.slow = v; }, // (2.4) for tests: the select screen in slow motion
    stageTest: (v) => { charStage.test = v; }, // (2.4) for tests: the chosen one puts its weapon away
    get chPick() { return chPick; },
    scene: { play: (lines) => playLines(lines), moment: (k) => playMoment(k), get on() { return sceneOn; }, wrenCall: () => { settings.wrenCall = true; }, state: () => ({ wrenCall: !!settings.wrenCall, sceneOn, op: opening.active, mode, load: loading.open, map: world.map && world.map.id, t: wrenCallT }) }, // (14 Dec) for tests
  };

  // (1.106) Ko Ko, 14 December 2026: "the character portraits also show blank before it is loaded for a few seconds".
  // Every class's and subclass's portrait is fetched at once, and the loading screen holds until they, and every
  // picture on the title page, are in; the large paintings follow behind it, the chosen class's first.
  const prePics = [], prefetch = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; prePics.push(im); return im; };
  const portraitIds = [...Object.keys(CLASSES), ...Object.keys(SPECS)];
  for (const id of portraitIds) prefetch(`portraits/class/${id}.webp`);
  setMode('title');
  window.awBootReady?.();
  requestAnimationFrame(frame);
  loading.until(() => {
    const n = picturesPending($('title')) + prePics.filter((im) => !im.complete).length, all = prePics.length + 4;
    return n === 0 ? 1 : Math.max(0.1, 1 - n / all);
  }, { min: 350, max: 15000, title: 'Loading' }).then(() => {
    const first = [settings.cls, ...specsFor(settings.cls)], rest = portraitIds.filter((id) => !first.includes(id));
    for (const id of first) prefetch(`portraits/class/large/${id}.webp`);
    setTimeout(() => { for (const id of rest) prefetch(`portraits/class/large/${id}.webp`); }, 1500);
  });
  // (1.5) back through the tear from Lacuna: straight on to where the hero left off (the Verge), as Explore would
  if (new URLSearchParams(location.search).get('from') === 'lacuna') {
    history.replaceState(null, '', location.pathname);
    let tries = 0;
    let via = 'offline';
    try { via = localStorage.getItem('afterwish-crack-from') || 'offline'; } catch { /* private window */ }
    const go = () => {
      // the way they left: online (signed in, on the server world) or in this browser
      const b = via === 'online' && !$('title-in').classList.contains('hidden') ? $('btn-online') : !$('title-in').classList.contains('hidden') ? $('btn-explore-offline') : $('btn-explore');
      if (b && !b.disabled && mode === 'title') {
        // (15 Dec) the hero who left, straight in (the buttons open the character select now)
        if (b === $('btn-online') && passOrPublic()) goOnline(false); else if (b === $('btn-online')) b.click(); else startExplore();
        // once the hero is in the world (online, that takes a moment): on to the Verge, where the crack is
        let waits = 0;
        const arrive = () => {
          if (mode !== 'play' || !world || !world.map) { if (waits++ < 80) setTimeout(arrive, 250); return; }
          if (world.keepOpen && world.keepOpen()) world.command({ type: 'travel', to: 'verge' });
          setTimeout(() => hud.banner('A flashback', 'Before the crack, when you still remembered. What you are now, over there, makes you stronger here (+' + Math.round(echoOf(lacunaEchoNow()) * 100) + '%)'), 1500);
        };
        setTimeout(arrive, 600);
      }
      else if (tries++ < 50) setTimeout(go, 150);
    };
    setTimeout(go, 300);
  }
}

// Inside the Claude artifact viewer, `hot` restores state across a republish.
// Everywhere else it does not exist and the game simply starts.
if (window.claude?.hot?.ready) window.claude.hot.ready((data) => start(data || {}));
else start(window.claude?.hot?.data ?? {});
