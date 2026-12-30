// (level 200) The Boss Hall: daily and weekly bosses, as MapleStory's Zakum and Horntail.
//
// Ko Ko, 13 December 2026: "grinding in the game may not be fun now so I would like more daily bosses and weekly bosses.
// the weekly bosses have a chance to drop the eternal fragments that they can use to craft eternal gear ... Maybe we
// should make immortal gear only dropped by daily bosses". He chose four daily bosses (levels 100, 125, 150, 175, each
// Normal and Hard) and two weekly ones.
//
// - Entered from any town (the Boss Hall window, the B key or the Waygate), each into its own room; the way out leads
//   back to the town you came from.
// - Each boss can be cleared once a day (daily) or once a week (weekly), on either difficulty; Hard opens once Normal
//   has fallen to the hero. A try that fails can be tried again.
// - Daily: a share of a level's EXP at the boss's level (they help the climb to 200), gold, Immortal Fragments, and a
//   small chance of an Immortal: the only place Immortals and Immortal Fragments come from.
// - Weekly: Eternal Fragments (the only place they come from: an Eternal piece is forged and levelled with them), gold,
//   Immortal Fragments, and on Hard a chance of an Immortal.
// - Original bosses (docs/design/level200-build.md): no names or looks from any other game.
//
// The bosses and their rooms are added to ENEMIES and MAPS here (imported for that by world.js).
import { ENEMIES, BOSS_BASE, CHASE_KIT } from './defs.js';
import { MAPS } from './maps.js';
import { BOSS_LINES } from './story.js';

export const DIFFS = {
  easy: { name: 'Easy', hp: 0.4, dmg: 0.55, pay: 0.5 }, // (2.107.0) sim/bossdiff.js
  normal: { name: 'Normal', hp: 1, dmg: 1, pay: 1 },
  hard: { name: 'Hard', hp: 3.2, dmg: 1.6, pay: 2.5 },
  nightmare: { name: 'Nightmare', hp: 10, dmg: 2.3, pay: 5 }, // (2.107.0)
};
export const DIFF_IDS = ['easy', 'normal', 'hard', 'nightmare'];
/**
 * (skills rework, 14 December 2026) Every Boss Hall fight has thirty minutes, shown in the boss's frame as it runs down
 * (Ko Ko: "time limit for bosses of 30 mins displayed clearly", as MapleStory's). Out of time, the hero is carried back
 * to the town they came from, the boss is whole again, and the try can be made again (a failed try is not a clear).
 * Fight lengths, as MapleStory's player base finds them (TUNE below): a daily boss on Normal in two or three minutes to
 * a hero of its level in the gear it asks for, on Hard eight or so; a weekly boss on Normal in about six, on Hard near
 * twenty: the wall a hero gears past, inside the thirty minutes.
 */
export const BOSS_TIME = 30 * 60;

/** The bosses. level: theirs (and their room's); kind: daily or weekly. */
export const BOSS_HALL = {
  lantern: { name: 'The Lantern Matron', type: 'bh_lantern', level: 100, kind: 'daily', theme: 'drowned', song: 'starwell',
    blurb: 'The keeper of a lighthouse the sea took back. She still lights the way for ships that will never come.' },
  grindstone: { name: 'Old Grindstone', type: 'bh_grindstone', level: 125, kind: 'daily', theme: 'desert', song: 'starwell',
    blurb: 'The quarry the old city was cut from, stood up and still turning its mill.' },
  hollowmaw: { name: 'Hollowmaw', type: 'bh_hollowmaw', level: 150, kind: 'daily', theme: 'swamp', song: 'starwell',
    blurb: 'Whatever falls into the mire ends up in it. It is always hungry, and the mire is always falling.' },
  sablewing: { name: 'The Sablewing Matriarch', type: 'bh_sablewing', level: 175, kind: 'daily', theme: 'pale', song: 'starwell',
    blurb: 'Mother of every moth that ever flew at a candle. Her wings put out the light.' },
  vaelmor: { name: 'Vaelmor the Unslept', type: 'bh_vaelmor', level: 160, kind: 'weekly', theme: 'keep', song: 'starwell',
    blurb: 'A knight who swore to keep watch until the war was over. Nobody told him it was.' },
  hollowcrown: { name: 'The Hollow Crown', type: 'bh_hollowcrown', level: 190, kind: 'weekly', theme: 'ash', song: 'starwell',
    blurb: 'The crown of a kingdom that wanted a king so badly it went on ruling without one.' },
};
export const BOSS_HALL_IDS = Object.keys(BOSS_HALL);
/**
 * (2.21.0) The strongest Boss Hall boss a hero has beaten, for the Rankings (Ko Ko, 23 December 2026: "fastest clear
 * time for strongest bosses"): from the hero's best-per-boss record (bossing.js: 'type' or 'type:hard' -> { t }).
 * { id, hard, secs, rank } or null. rank: by the boss's level; of one boss, its Hard clear above its Normal one.
 */
export function bossTop(best) {
  let top = null;
  if (!best || typeof best !== 'object') return null;
  for (const id of Object.keys(BOSS_HALL)) {
    const B = BOSS_HALL[id];
    for (const hard of [0, 1, 2]) { // (2.107.0) Normal, Hard, Nightmare
      const r = best[B.type + ['', ':hard', ':nightmare'][hard]], secs = r && Number(r.t);
      if (!(secs > 0)) continue;
      const rank = B.level * 4 + hard * 2 + (B.kind === 'weekly' ? 1 : 0);
      if (!top || rank > top.rank || (rank === top.rank && secs < top.secs)) top = { id, hard, secs: Math.round(secs * 10) / 10, rank };
    }
  }
  return top;
}
export const DAILY_IDS = BOSS_HALL_IDS.filter((id) => BOSS_HALL[id].kind === 'daily');
export const WEEKLY_IDS = BOSS_HALL_IDS.filter((id) => BOSS_HALL[id].kind === 'weekly');

/**
 * What a clear pays, by kind and difficulty (Normal; Hard is DIFFS.hard.pay times the amounts and better odds).
 * exp: a share of the EXP from the boss's level to the next. immortal: the chance of an Immortal.
 */
export const PAY = {
  daily: { exp: 0.2, gold: 30000, fragments: 10, immortal: { easy: 0.01, normal: 0.03, hard: 0.08, nightmare: 0.2 } },
  weekly: { exp: 0.3, gold: 120000, fragments: 30, eternal: { easy: 2, normal: 6, hard: 15, nightmare: 35 }, immortal: { easy: 0, normal: 0, hard: 0.25, nightmare: 0.6 } },
};

/** A UTC day number and the week (as the Weekly Hunts count them). */
export const dayOf = (ms) => Math.floor(ms / 86400000);

/** A hero's record, cleaned: { day, week, daily: { id: diff }, weekly: { id: diff }, beaten: { id: ['normal', ...] } }. */
export function cleanHall(raw) {
  const out = { day: 0, week: 0, daily: {}, weekly: {}, beaten: {} };
  if (!raw || typeof raw !== 'object') return out;
  out.day = Math.max(0, Math.floor(Number(raw.day) || 0));
  out.week = Math.max(0, Math.floor(Number(raw.week) || 0));
  for (const k of ['daily', 'weekly']) for (const id of BOSS_HALL_IDS) if (raw[k] && DIFF_IDS.includes(raw[k][id])) out[k][id] = raw[k][id];
  for (const id of BOSS_HALL_IDS) if (raw.beaten && Array.isArray(raw.beaten[id])) out.beaten[id] = DIFF_IDS.filter((d) => raw.beaten[id].includes(d));
  return out;
}
/** The record turned to today and this week (yesterday's clears gone). */
export function hallNow(rec, day, week) {
  if (rec.day !== day) { rec.day = day; rec.daily = {}; }
  if (rec.week !== week) { rec.week = week; rec.weekly = {}; }
  return rec;
}
/** Why a hero may not go in now (a word for the client), or null. */
export function hallWhy(rec, id, diff, level, pre = true) {
  const B = BOSS_HALL[id];
  if (!B || !DIFFS[diff]) return 'unknown';
  if (level < B.level - (diff === 'easy' ? 15 : 10)) return 'level';
  if (!pre && !(rec.beaten[id] || []).length) return 'prequest'; // (2.14.0) its road first (hallquests.js); once beaten, always open
  if (diff === 'hard' && !(rec.beaten[id] || []).some((d) => d !== 'easy')) return 'normalFirst';
  if (diff === 'nightmare' && !(rec.beaten[id] || []).some((d) => d === 'hard' || d === 'nightmare')) return 'hardFirst'; // (2.107.0)
  if ((B.kind === 'daily' ? rec.daily : rec.weekly)[id]) return 'cleared';
  return null;
}

// ---- the bosses (each a kit of the shared boss moves and three of its own). Health set so that a hero at the boss's
// level takes about a minute and a half on Normal in Mythic gear (daily), three minutes in Immortals +5 or +10 (weekly),
// standing and hitting: /tmp measure, test/bosshall.test.mjs keeps it there.
const def = (o) => ({ model: 'boss', heavy: true, boss: true, poise: 5, parryStun: 3.5, drop: 1, cost: 0, ai: 'boss', speed: 3.2, radius: 1.5, height: 4, ...o });
Object.assign(ENEMIES, {
  bh_lantern: def({ name: 'The Lantern Matron', hp: 126000, exp: 0, look: { scale: 1.1, colors: [0x6ab0a0, 0xd8f0ff, 0x16302c] }, atkCd: [0.7, 1.2], title: 'Who keeps the light', hall: 'lantern',
    attacks: [
      ...BOSS_BASE({ size: 1.1, pace: 0.95, dmg: 30, slam: 7.5, shots: 9, spread: 1.6, shotSpeed: 12 }),
      { name: 'beacon', shape: 'spiral', trigger: 16, windup: 0.9, recover: 2.6, dmg: 16, parryable: true, lockAt: 0, arms: 3, every: 0.24, turn: 0.18, dur: 3.0, speed: 8, life: 3.4, cd: 11, fx: 'frost' },
      { name: 'undertow', shape: 'circle', trigger: 14, radius: 5, offset: 0, windup: 1.5, recover: 1.4, dmg: 48, parryable: false, lockAt: 0, pull: 3, cd: 13, hpBelow: 0.8, fx: 'frost' },
      { name: 'squall', shape: 'rain', trigger: 22, windup: 0.6, recover: 1.0, dmg: 30, parryable: false, lockAt: 0, count: 8, gap: 0.2, fall: 0.8, radius: 2.2, cd: 9, fx: 'frost' },
      ...CHASE_KIT({ size: 1.1, pace: 0.95, dmg: 30 }),
    ] }),
  bh_grindstone: def({ name: 'Old Grindstone', hp: 93600, exp: 0, speed: 2.6, radius: 1.8, height: 4.8, look: { scale: 1.3, colors: [0x9a8a70, 0xffb040, 0x3a3024] }, atkCd: [0.9, 1.5], title: 'What the city was cut from', hall: 'grindstone',
    attacks: [
      ...BOSS_BASE({ size: 1.3, pace: 1.1, dmg: 38, slam: 9, shots: 5, spread: 1.0, shotSpeed: 10 }),
      { name: 'quarryfall', shape: 'rain', lattice: { n: 3, cell: 2.8, gap: 1.2 }, trigger: 18, windup: 0.8, recover: 1.4, dmg: 40, parryable: false, lockAt: 0, count: 0, gap: 0, fall: 1.1, radius: 1.4, cd: 12, fx: 'ember' },
      { name: 'millturn', shape: 'cage', trigger: 16, radius: 5, windup: 0.9, recover: 1.1, dmg: 52, parryable: false, lockAt: 0, fuse: 1.2, hold: 2.4, cd: 14, hpBelow: 0.75, fx: 'ember' },
      { name: 'faultline', shape: 'beam', trigger: 18, length: 18, width: 2.6, windup: 1.1, recover: 1.3, dmg: 50, parryable: false, lockAt: 0.25, cd: 8, fx: 'ember' },
      ...CHASE_KIT({ size: 1.3, pace: 1.1, dmg: 38 }),
    ] }),
  bh_hollowmaw: def({ name: 'Hollowmaw', hp: 62000, exp: 0, speed: 3.0, radius: 1.8, height: 4.5, look: { scale: 1.25, colors: [0x3a4a2a, 0x9fe07a, 0x141c10] }, atkCd: [0.7, 1.3], title: 'Where the mire goes', hall: 'hollowmaw',
    attacks: [
      ...BOSS_BASE({ size: 1.25, pace: 1, dmg: 36, slam: 8, shots: 11, spread: 2.2, shotSpeed: 12 }),
      { name: 'swallow', shape: 'tether', trigger: 20, windup: 0.9, recover: 0.9, dmg: 30, parryable: false, lockAt: 0, hold: 5, snap: 14, reel: 1.2, cd: 12, hpBelow: 0.85, fx: 'gold' },
      { name: 'bogspit', shape: 'shot', around: true, trigger: 12, windup: 0.9, recover: 1.0, dmg: 22, parryable: true, lockAt: 0, speed: 10, count: 14, spread: 0, cd: 8, fx: 'ember' },
      { name: 'sinkhole', shape: 'circle', trigger: 14, radius: 5.5, offset: 0, windup: 1.6, recover: 1.5, dmg: 58, parryable: false, lockAt: 0, pull: 3.5, cd: 14, hpBelow: 0.6 },
      ...CHASE_KIT({ size: 1.25, pace: 1, dmg: 36 }),
    ] }),
  bh_sablewing: def({ name: 'The Sablewing Matriarch', hp: 43200, exp: 0, speed: 3.6, look: { scale: 1.2, colors: [0x2a1a3a, 0xc8c0e8, 0x0c0814] }, atkCd: [0.6, 1.1], title: 'Who puts out the light', hall: 'sablewing',
    attacks: [
      ...BOSS_BASE({ size: 1.2, pace: 0.85, dmg: 36, slam: 7.5, shots: 13, spread: 2.6, shotSpeed: 15 }),
      { name: 'eyespots', shape: 'spiral', trigger: 16, windup: 0.9, recover: 2.8, dmg: 18, parryable: true, lockAt: 0, arms: 5, every: 0.2, turn: -0.2, dur: 3.2, speed: 9, life: 3.4, cd: 11, fx: 'gold' },
      { name: 'dustfall', shape: 'rain', trigger: 26, windup: 0.6, recover: 0.9, dmg: 36, parryable: false, lockAt: 0, count: 10, gap: 0.18, fall: 0.8, radius: 2.4, cd: 8, fx: 'gold' },
      { name: 'wingbeat', shape: 'circle', trigger: 10, radius: 6, offset: 0, windup: 1.3, recover: 1.4, dmg: 50, parryable: false, lockAt: 0, cd: 12, hpBelow: 0.7, fx: 'gold' },
      ...CHASE_KIT({ size: 1.2, pace: 0.85, dmg: 36 }),
    ] }),
  bh_vaelmor: def({ name: 'Vaelmor the Unslept', hp: 576000, exp: 0, speed: 3.8, radius: 1.4, height: 3.8, look: { scale: 1.05, colors: [0x22263a, 0xffd27a, 0x0a0a12] }, atkCd: [0.5, 0.9], title: 'Who keeps the watch', hall: 'vaelmor',
    attacks: [
      ...BOSS_BASE({ size: 1.1, pace: 0.75, dmg: 40, slam: 7, shots: 7, spread: 1.4, shotSpeed: 16 }),
      { name: 'longwatch', shape: 'beam', trigger: 20, length: 22, width: 2.2, windup: 0.9, recover: 1.0, dmg: 56, parryable: true, lockAt: 0.2, cd: 7, fx: 'gold' },
      { name: 'oath', shape: 'cage', trigger: 16, radius: 4.5, windup: 0.85, recover: 1.0, dmg: 60, parryable: false, lockAt: 0, fuse: 1.1, hold: 2.2, cd: 13, hpBelow: 0.8, fx: 'iron' },
      { name: 'reveille', shape: 'circle', trigger: 12, radius: 5, offset: 0, windup: 1.4, recover: 1.2, dmg: 62, parryable: false, lockAt: 0, pull: 3, cd: 12, hpBelow: 0.5, fx: 'gold' },
      ...CHASE_KIT({ size: 1.1, pace: 0.75, dmg: 40 }),
    ] }),
  bh_hollowcrown: def({ name: 'The Hollow Crown', hp: 792000, exp: 0, speed: 3.0, radius: 1.7, height: 5, look: { scale: 1.3, colors: [0x8a1a1a, 0xffd24a, 0x200808] }, atkCd: [0.6, 1.1], title: 'What rules when no one does', hall: 'hollowcrown',
    attacks: [
      ...BOSS_BASE({ size: 1.3, pace: 0.85, dmg: 44, slam: 8.5, shots: 13, spread: 2.4, shotSpeed: 14 }),
      { name: 'edict', shape: 'beam', trigger: 22, length: 22, width: 2.6, windup: 1.0, recover: 1.1, dmg: 60, parryable: false, lockAt: 0.25, cd: 7, fx: 'gold' },
      { name: 'tithe', shape: 'rain', trigger: 28, windup: 0.6, recover: 0.9, dmg: 42, parryable: false, lockAt: 0, count: 12, gap: 0.16, fall: 0.8, radius: 2.4, cd: 8, fx: 'gold' },
      { name: 'coronation', shape: 'spiral', trigger: 16, windup: 1.0, recover: 3.0, dmg: 20, parryable: true, lockAt: 0, arms: 6, every: 0.22, turn: 0.17, dur: 3.4, speed: 9, life: 3.6, cd: 12, hpBelow: 0.75, fx: 'gold' },
      { name: 'yoke', shape: 'tether', trigger: 20, windup: 0.9, recover: 0.8, dmg: 34, parryable: false, lockAt: 0, hold: 6, snap: 14, reel: 1.0, cd: 13, hpBelow: 0.5, fx: 'gold' },
      ...CHASE_KIT({ size: 1.3, pace: 0.85, dmg: 44 }),
    ] }),
});

// Tuned in real fights (a bot that moves, dodges a little and drinks): Normal falls in about two and a half minutes to
// a hero at the boss's level in Mythic gear (daily) and in about six to one in Immortals +5 or +10 (weekly), without the
// hero falling. [health, damage] on the kits above.
export const TUNE = { bh_lantern: [0.2, 0.5], bh_grindstone: [0.2, 0.5], bh_hollowmaw: [0.2, 0.35], bh_sablewing: [0.2, 0.35], bh_vaelmor: [0.16, 0.5], bh_hollowcrown: [0.16, 0.5] };
for (const [t, [h, d]] of Object.entries(TUNE)) { ENEMIES[t].hp = Math.round(ENEMIES[t].hp * h); for (const a of ENEMIES[t].attacks) a.dmg = Math.round(a.dmg * d * 10) / 10; }

// as defs.js does for every enemy it holds (these are added after it has run)
for (const B of Object.values(BOSS_HALL)) {
  const d = ENEMIES[B.type];
  d.type = B.type;
  d.attackByName = {};
  for (const a of d.attacks) d.attackByName[a.name] = a;
  d.chainOnly = new Set(d.attacks.map((a) => a.chain).filter(Boolean));
}

// ---- their rooms: a round floor, the boss alone, one way out (to the town the hero came from: see world.js)
for (const [id, B] of Object.entries(BOSS_HALL)) {
  MAPS['bh_' + id] = {
    name: B.name, theme: B.theme, radius: 30, level: B.level, levelSpan: 0, bossOnly: true, hall: id, song: B.song,
    blurb: B.blurb, roster: {}, spawns: 0, trees: 10, rocks: 16, boss: B.type,
    portals: [{ to: 'town', angle: 0 }],
  };
}

// ---- what they say (a greeting, their own moves, near the end, and last)
Object.assign(BOSS_LINES, {
  bh_lantern: {
    intro: 'Mind the rocks, sailor. I have kept the light for you.',
    beacon: 'Look at the light. Only at the light.',
    undertow: 'Come in out of the cold. The water is warm, down here.',
    squall: 'Weather coming in. It always is.',
    low: 'Is that a ship? No. It never is.',
    death: 'Who will keep the light now?',
  },
  bh_grindstone: {
    intro: 'More stone. The city always wants more stone.',
    quarryfall: 'Stand still. I will cut you square.',
    millturn: 'Round. And round. And round.',
    faultline: 'Every block has a grain. So do you.',
    low: 'They built a whole city out of me. Not one of them came back.',
    death: 'Let the wheel stop. At last.',
  },
  bh_hollowmaw: {
    intro: 'Hungry. Always hungry.',
    swallow: 'Come closer. Closer.',
    bogspit: 'The mire gives back what it does not want.',
    sinkhole: 'Down. Everything goes down.',
    low: 'Still hungry. Still...',
    death: 'Full. Finally... full.',
  },
  bh_sablewing: {
    intro: 'Hush, little light. Mother is here.',
    eyespots: 'Every eye on my wings is watching you.',
    dustfall: 'Sleep. Sleep, and do not dream.',
    wingbeat: 'Out, candle.',
    low: 'Why do you burn so bright? It only brings us to you.',
    death: 'The dark is still here. It always will be.',
  },
  bh_vaelmor: {
    intro: 'Halt. Name and banner. No one passes while I keep the watch.',
    longwatch: 'I have stood here a thousand nights. I can stand one more.',
    oath: 'I swore. I swore. I swore.',
    reveille: 'Up! To arms! The enemy is at the wall!',
    low: 'Is it morning yet? Tell me it is morning.',
    death: 'Relieved of the watch... at last. Thank you.',
  },
  bh_hollowcrown: {
    intro: 'Kneel. The kingdom requires a subject.',
    edict: 'By order of the throne.',
    tithe: 'Everything you have is owed.',
    coronation: 'Long live the king. Long live the king.',
    yoke: 'You belong to the realm.',
    low: 'There must be a king. There must be.',
    death: 'Who... will rule... now?',
  },
});
