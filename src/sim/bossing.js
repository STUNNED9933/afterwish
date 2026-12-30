// (2.16.0) Bossing 2.0. Ko Ko, 21 December 2026: "one area i recommend to upgrade among many is the bossing experience.
// When i come back i would like the game to feel as though there is a totally new experience." He chose five lives a
// try (as MapleStory's death count). docs/design/bossing-2.md has the why.
//
// Every boss that has a room of its own (and every boss anywhere, for the Break) now has:
// - Lives (LIVES): falling in a boss's room costs a life and you are back on your feet in a few seconds, by the way in;
//   the boss keeps the health it has lost. With none left, the try is over as before.
// - The Break (BREAK): a gauge under its health that your blows fill (a parry far more). Full, the boss is Broken:
//   down for a few seconds and taking more from everything. Each Break needs a little more than the last. The fight
//   gets a rhythm: build, break, burst.
// - A signature mechanic (BOSS_MECH), twice a fight (at its health marks): one of three kinds, each read in a second
//     ward:    it raises wards round the room and takes far less while any stands; break them all and it is Broken
//     haven:   it holds still and darkens the room; one circle of light is safe, outside it a heavy blow lands
//     channel: it gathers itself for a great blow; hurt it enough before it finishes and it is Broken, or the blow lands
// - A second phase at half health (PHASE2): its own line, and it hits a little harder.
// - A result when it falls (bossResult): the time, lives used, Breaks, parries, blows taken, your skills' shares and a
//   grade for how cleanly it went (never for gear), and your best time against it on this hero.
import { FEAT } from './feats.js'; // (2.64.0)
import { ENEMIES } from './defs.js';
import { MAPS } from './maps.js';
import { BOSS_LINES } from './story.js';
import { dCos, dSin, dHypot } from './dmath.js';

export const LIVES = { n: 5, revive: 3 };
export const ROOM_TIME = 30 * 60; // (2.77.4) roomClock
/** (2.16.0) Seconds of standing on a boss room's door, mid-fight, before it takes you (elsewhere CONFIG.PORTAL_TIME). */
export const BOSS_DOOR = 3;
export const BREAK = { fill: 0.08, grow: 1.25, growMax: 2.5, parry: 0.12, perfect: 0.2, dur: 6, taken: 1.3 };
export const MECH = {
  ward: { n: 3, hp: 0.03, taken: 0.25, ring: 8.5 },
  haven: { warn: 5.5, safe: 3.4, perHero: 0.8, hurt: 0.6, near: 7, far: 13 },
  channel: { dur: 6, need: 0.04, hurt: 0.55, bolder: 1.12, ring: 5.5 },
};
/**
 * (2.77.4) A boss's bite: every blow of a boss takes at least this share of your health, by its wind-up (nightmareBlow: a quick one 12%, a
 * slow one 45%, a volley's shared out) times `k` for the boss's level. Ko Ko, 28 Dec 2026: "The boss also did too little dmg for a boss fight
 * that gives players 5 [lives]. I could tank so many hits, so it should do more % hp dmg." Measured (tools/bossbite.mjs): from level 100 up an
 * ordinary blow took 1 to 4% and only the killing ones were felt. A floor, not an addition: what already hits harder is left alone, armour
 * does not soften it, and your damage reduction still does (down to `soft` of it).
 */
export const BITE = { from: 40, k: [[40, 0.2], [100, 0.4], [150, 0.5], [200, 0.6]], hard: 1.35, gauntlet: 0.7, soft: 0.55, least: 0.015 };
export const DIFF_BITE = { easy: 0.6, normal: 1, hard: BITE.hard, nightmare: 1.75 };
export function bossBite(e, blowPct) {
  if (!(blowPct > 0) || !e || !e.def || !e.def.boss || e.def.dummy || !(e.level >= BITE.from)) return 0;
  const K = BITE.k;
  let k = K[K.length - 1][1];
  for (let i = 1; i < K.length; i++) if (e.level <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; k = x + ((y - x) * (e.level - a)) / (b - a); break; }
  k *= DIFF_BITE[e.lairDiff || e.hallDiff] || 1; // (2.107.0) Easy, Normal, Hard, Nightmare (sim/bossdiff.js)
  if (e.gauntlet) k *= BITE.gauntlet; // (its floors have a climb of their own)
  return Math.max(BITE.least, blowPct * k);
}
export const PHASE2 = { at: 0.5, dmg: 1.1 };
/**
 * (2.16.8) Phase bars. Ko Ko: "for mobs with phases (like the unmade), the hp bars should be separate, with an animation
 * when their hp drops below 20% and only then start the next phase. Endgame players who can burst fast enough before the
 * animation is complete will have a chance to skip the phases. Also a dialog between the phases."
 * A boss with phases splits its health into one bar a phase (the Unmade three, a Bossing 2.0 boss two). When the bar in
 * play falls under `at` (20%) of itself, the boss stops to change (`dur` s): it says its piece, takes every blow (none
 * of them wasted: what passes the bar's end runs into the next) and does nothing else. When the change is done it
 * enters the phase whose bar its health is in, on that bar (what was left of the old one goes): burst through the next
 * bar while it changes and that phase never comes.
 */
export const PHASES = { at: 0.2, dur: 4, line2: 1.8 };
/** How many phases (bars) a boss has: the final boss three, the bosses built on Bossing 2.0 two, the rest one. */
export const phasesOf = (e) => (e.def.final ? 3 : BOSS_MECH[e.type] ? 2 : 1);
/** The bar (1-based) a health of `hp` out of `max` is in, of `n`. */
export const barOf = (hp, max, n) => Math.max(1, Math.min(n, n - Math.ceil((n * Math.max(0, hp)) / max - 1e-9) + 1));
/** How full the bar in play is (0 to 1). */
export const barFrac = (hp, max, n) => { const per = max / n, k = barOf(hp, max, n); return Math.max(0, Math.min(1, (hp - (n - k) * per) / per)); };
/** Grades, by how cleanly a fight went (lives used, heavy blows taken): never by gear or time. */
export const GRADES = [
  { g: 'S', downs: 0, heavy: 2 },
  { g: 'A', downs: 0, heavy: 6 },
  { g: 'B', downs: 1, heavy: 99 },
  { g: 'C', downs: 3, heavy: 99 },
  { g: 'D', downs: 99, heavy: 99 },
];
export const HEAVY = 0.15; // a blow of this much of your health or more is a heavy one

/**
 * Each boss's signature (kind, the health marks it comes at, and what it says). The road's, the Far Lands', the
 * Deep's and the Boss Hall's; the Caelum and Chapter 2 bosses keep the mechanics they were built with (they have the
 * lives, the Break and the result too).
 */
export const BOSS_MECH = {
  boss: { kind: 'channel', name: 'The Last Count', say: 'Every soul through this gate is counted. Every one.' },
  boss2: { kind: 'ward', name: 'The Seedbeds', say: 'Grow, my patients. Grow and keep me well.' },
  boss3: { kind: 'haven', name: 'Lullaby Dark', say: 'Hush now. Only the cradle is safe.' },
  herald: { kind: 'channel', name: 'The Proclamation', say: 'Hear ye! Hear ye! Kneel for the reading!' },
  far_lampcalls: { kind: 'haven', name: 'The Lamp Goes Out', say: 'Come to the light. Only to the light.' },
  far_heartwood: { kind: 'ward', name: 'Saplings', say: 'My roots go deeper than your blade.' },
  far_namecaller: { kind: 'channel', name: 'Your True Name', say: 'I know your name. I only need to finish saying it.' },
  far_stareater: { kind: 'haven', name: 'Swallowed Sky', say: 'One star left. Stand under it, if you can.' },
  far_otherself: { kind: 'ward', name: 'Other Lives', say: 'Look. All the ones you could have been.' },
  far_aurel: { kind: 'channel', name: 'Midas Hour', say: 'Hold still. Gold does not hurt for long.' },
  far_stairwarden: { kind: 'channel', name: 'The Last Step', say: 'One more step and you are mine.' },
  far_oldwant: { kind: 'ward', name: 'Little Wants', say: 'Feed them. They are only small wants.' },
  cinder: { kind: 'haven', name: 'Ashfall', say: 'Everything burns. Find the one cold place.' },
  undertow: { kind: 'haven', name: 'High Water', say: 'The tide is coming in. There is one dry stone.' },
  rootmother: { kind: 'ward', name: 'Nursery', say: 'My children will keep me.' },
  choir: { kind: 'channel', name: 'Crescendo', say: 'Sing with us. Louder. LOUDER.' },
  stillness: { kind: 'channel', name: 'Held Breath', say: 'Do not move. Do not breathe.' },
  bh_lantern: { kind: 'ward', name: 'The Harbour Lamps', say: 'Light the lamps. Every lamp, for every ship.' },
  bh_grindstone: { kind: 'channel', name: 'The Mill Turns', say: 'Feed the mill. Feed it.' },
  bh_hollowmaw: { kind: 'haven', name: 'Rising Mire', say: 'The mire is rising. One stone stays dry.' },
  bh_sablewing: { kind: 'haven', name: 'The Last Candle', say: 'Out, out, every light but one.' },
  bh_vaelmor: { kind: 'channel', name: 'The Last Watch', say: 'To arms! Hold the wall! HOLD IT!' },
  bh_hollowcrown: { kind: 'ward', name: 'Loyal Subjects', say: 'Guards! Your king commands it!' },
};
export const MECH_AT = [0.75, 0.35];
/**
 * The day's Boss Bounty: one boss a day for each hero (among those with a room it is ready for: no more than a few
 * levels above it), the same for everyone at that level. Beaten with grade A or better, it pays: starglass shards and
 * gold (as much as a day's dailies give a hero of that level). A reason to go back to a boss you can already beat, and
 * to beat it well.
 */
export const BOUNTY = { shards: 15 /* (2.60.0: 3) */, gold: 400, grades: 'SA', ahead: 5 };
/** Today's bounty boss for a hero of `level` on day `day`: one of the Bossing 2.0 bosses at or below their level. */
export function bountyFor(day, level, levels) {
  const ok = Object.keys(BOSS_MECH).filter((t) => (levels[t] || 999) <= level + BOUNTY.ahead).sort();
  if (!ok.length) return null;
  let s = (day * 2654435761 + Math.floor(level / 20) * 97) >>> 0;
  s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
  return ok[s % ok.length];
}
/** Each Bossing 2.0 boss's level, as its room's (the Boss Hall's are added once bosshall.js has run: bossLevels()). */
export const BOSS_LEVELS = {};
export function bossLevels() {
  for (const m of Object.values(MAPS)) if (m.bossOnly && m.boss && BOSS_MECH[m.boss] && !(BOSS_LEVELS[m.boss] <= m.level)) BOSS_LEVELS[m.boss] = m.level;
  return BOSS_LEVELS;
}

/**
 * How long a boss should take an average player of its level in the gear such a player usually has (seconds), by kind:
 * MapleStory's, as Ko Ko set them ("a daily boss on Normal in two or three minutes"; a weekly one about six). Measured
 * (tools/bossttk.mjs, four subclasses, the ledger's gear) the bosses ran from a second to never: a boss now takes
 * BOSS_TUNE's health and damage, fitted to these (node tools/bossttk.mjs --fit). The Caelum and Chapter 2 bosses are
 * left as they are (built for Eternal gear).
 */
export const BOSS_TARGET = { road: 120, far: 150, deep: 180, daily: 150, weekly: 360 };
export const BOSS_GROUP = {
  boss: 'road', boss2: 'road', boss3: 'road', herald: 'road',
  far_lampcalls: 'far', far_heartwood: 'far', far_namecaller: 'far', far_stareater: 'far', far_otherself: 'far', far_aurel: 'far', far_stairwarden: 'far', far_oldwant: 'far',
  cinder: 'deep', undertow: 'deep', rootmother: 'deep', choir: 'deep', stillness: 'deep',
  bh_lantern: 'daily', bh_grindstone: 'daily', bh_hollowmaw: 'daily', bh_sablewing: 'daily', bh_vaelmor: 'weekly', bh_hollowcrown: 'weekly',
};
// @boss-tune (tools/bossttk.mjs --fit rewrites from here to the end marker): type -> [health, damage]
// (2.101.0) 30 December 2026, all twelve paths this time and not four: the road's bosses had slipped to 68 to 91 s of their 120 as the paths grew stronger, and four of Lacuna's to 39 to 71
// (What Looks Back fell to a Ley Mage in six seconds). The road is at its 120 again and those four at about 110; the other eight of Lacuna's take 105 to 210 and stay as they were.
export const BOSS_TUNE = {
  boss: [3.574, 0.968],
  boss2: [4.1, 1],
  boss3: [14.922, 1],
  herald: [172, 1],
  cinder: [9.9, 0.328],
  undertow: [8.284, 0.64],
  rootmother: [5.115, 0.512],
  choir: [5.614, 0.512],
  stillness: [3.9, 0.262], // (2.16.8 by hand: phase bars shortened it, 139 s of 180)
  far_lampcalls: [8.822, 1],
  far_heartwood: [7.451, 1],
  far_namecaller: [9.043, 1],
  far_stareater: [5.34, 1],
  far_otherself: [4.366, 1],
  far_aurel: [5.508, 1],
  far_stairwarden: [5.408, 1],
  far_oldwant: [4.454, 1],
  bh_lantern: [34.729, 1],
  bh_grindstone: [45.71, 1],
  bh_hollowmaw: [81.209, 1],
  bh_sablewing: [127.597, 1],
  bh_vaelmor: [29.688, 1],
  bh_hollowcrown: [11.454, 1],
  cairnlord: [1.3, 0.8], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  circlekeeper: [1, 0.64], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  ashmother: [1, 0.8], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  seneschal: [1, 0.6], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  regent: [1, 0.538], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  ondra: [1, 0.6], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  clockless: [1, 0.6], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  threadbearer: [1, 0.384], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  orison: [1.4, 0.6], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  weight: [1.4, 0.23], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
  lookback: [1.45, 0.48], // (2.17.0) Lacuna on the climb: its blows for a hero in the gear of its level (tools: reorder/lfit.mjs)
};
// @boss-tune-end

// The ward: still, no attacks of its own (a summon), its health set when raised
ENEMIES.boss_ward = {
  name: 'Ward', model: 'spitter', look: { scale: 1.05, colors: [0xffe9a8, 0x7a5a20] },
  hp: 1000, speed: 0, radius: 0.9, height: 2.6, exp: 0, poise: 99, parryStun: 0, drop: 0, cost: 0, ai: 'static', still: true, summon: true, atkCd: [99, 99], ward: true, type: 'boss_ward',
  attacks: [{ name: 'none', shape: 'arc', trigger: -1, range: 0, angle: 0, windup: 1, recover: 1, dmg: 0, parryable: true, lockAt: 0 }],
};
ENEMIES.boss_ward.attackByName = { none: ENEMIES.boss_ward.attacks[0] };
ENEMIES.boss_ward.chainOnly = new Set();

/** Whether a map is a boss's own room (lives count there). */
export const bossRoom = (mapId) => !!(MAPS[mapId] && MAPS[mapId].bossOnly);

/** (2.16.0) A save's best-per-boss record, cleaned. */
export function cleanBossBest(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw).slice(0, 200)) {
    if (!/^[a-z0-9_]{1,32}(:[a-z]{1,12})?$/.test(k) || !v || typeof v !== 'object') continue;
    const t = Number(v.t);
    if (!(t > 0)) continue;
    out[k] = { t: Math.round(t * 10) / 10, g: 'SABCD'.includes(String(v.g)) && String(v.g).length === 1 ? String(v.g) : 'D', n: Math.max(1, Math.min(1e6, Math.floor(Number(v.n) || 1))) };
  }
  return out;
}

/** The grade of a fight: { downs, heavy } -> 'S' to 'D'. */
export function gradeOf(downs, heavy) {
  for (const G of GRADES) if (downs <= G.downs && heavy <= G.heavy) return G.g;
  return 'D';
}

export const bossingMethods = {
  // (2.51.3) A boss's own room. Ko Ko, 25 Dec 2026: "the boss should only spawn when the player first enters the map. the player can start the boss again by leaving and
  // entering again but they should be warned before that only the first clear a day gives rewards". It came back a minute after it fell, on top of whoever was still
  // picking up what it left. Now it is there when someone walks in, and not again until someone walks in again.
  /** Is this a boss's own room (not the Boss Hall's or the Gauntlet's, which keep their own rules)? */
  bossRoomNow() {
    const M = this.map && MAPS[this.map.id];
    return !!(M && M.bossOnly && !M.hall && !M.gauntlet && this.mode === 'explore' && !this.trial);
  },
  /** Someone walked into a room others are already in: its boss is there for them, if the last one has fallen. */
  bossRoomEnter() {
    if (!this.bossRoomNow() || !this.camps || this.enemies.some((e) => e.def.boss && !e.dead)) return;
    for (const camp of this.camps) for (const slot of camp.slots) if (slot.id == null && slot.timer < 1e8 && this.bossSlot(slot, camp)) slot.id = this.spawnCamp(slot, camp).id;
  },
  /**
   * (2.77.4) Thirty minutes for a boss in a room of its own, as in the Boss Hall (bosshall.js BOSS_TIME), shown under its health. Ko Ko, 28 Dec 2026: "the boss did not have a
   * 30 min timer to show that there is a time limit for the fight." It starts when the boss can be fought, is everyone's in the room, and stops when the boss falls. Out of time:
   * out by the door, and the boss is whole again.
   */
  roomClock() {
    if (!this.bossRoomNow() || (MAPS[this.map.id] && (MAPS[this.map.id].tutorial || MAPS[this.map.id].opening))) return;
    const id = this.map.id, b = this.enemies.find((e) => e.def.boss && !e.dead && !e.lairHold && !(e.offerT > 0));
    for (const h of this.heroes) if (h.player.roomRun && (!b || h.player.roomRun.map !== id)) h.player.roomRun = null;
    if (!b) return;
    let until = 0;
    for (const h of this.heroes) { const r = h.player.roomRun; if (r && (!until || r.until < until)) until = r.until; }
    if (!until) until = this.time + ROOM_TIME;
    for (const h of this.heroes) if (!h.player.roomRun) h.player.roomRun = { map: id, until };
    if (this.time < until) return;
    const door = this.map.portals && this.map.portals[0] ? this.map.portals[0].to : 'haven', name = b.def.name;
    b.hp = b.maxHp; b.ph = 1; b.mechDone = 0; b.brk = 0;
    for (const h of this.heroes.slice()) this.as(h, (p) => { p.roomRun = null; this.emit('hallTimeUp', { id, name, mins: Math.round(ROOM_TIME / 60), door: true }); if (!p.dead) this.goMap(this.homeOf(door), null); });
  },
  /** Has this hero had today's reward from a boss (`type`) on Normal, or on Hard? */
  bossHadToday(type, hard = false, p = this.player) {
    const D = p && p.bossDay, day = Math.floor(Date.now() / 86400000); if (!D) return false;
    if (hard === 'nightmare') return D.week === Math.floor(day / 7) && !!(D.nm && D.nm[type]); // (2.107.0) once a week
    if (hard === 'easy') return D.day === day && !!(D.got && D.got[type]); if (hard === 'normal') hard = false;
    return D.day === day && !!(hard ? D.hd && D.hd[type] : D.got && D.got[type] === 1);
  },
  /** A room's boss beaten again the same day: it pays nothing (counted, and said). The first of each day, on Normal and on Hard, pays in full. */
  bossAgain(e) {
    if (!e.def.boss || e.remnant || e.nightmare || e.def.hall || !this.bossRoomNow() || !this.bossHadToday(e.type, e.lairDiff || 'normal')) return false;
    const p = this.player;
    p.bossKills[e.type] = (p.bossKills[e.type] || 0) + 1;
    this.emit('lairPaid', { name: e.def.name, hard: e.lairDiff === 'hard', diff: e.lairDiff || 'normal' });
    return true;
  },
  /** What the door of a boss's room says to a hero who has had today's Normal reward ({ to, name, hard: Hard still pays }), or null. */
  bossDoorAsk(to, p = this.player) {
    const M = MAPS[to];
    if (!M || !M.bossOnly || M.hall || M.gauntlet || this.mode !== 'explore' || this.trial || (p && p.nightmare)) return null;
    const type = M.boss || M.lairBoss;
    if (!type || !ENEMIES[type] || !this.bossHadToday(type, false, p)) return null;
    return { to, room: M.name, name: ENEMIES[type].name, hard: !this.bossHadToday(type, true, p) };
  },
  /** In all the same: through the door the hero stands at. */
  bossGo(to) {
    const p = this.player, g = this.map && this.map.portals && this.map.portals.find((q) => q.to === to && dHypot(p.x - q.x, p.z - q.z) < q.r + 2.5);
    if (p.dead || !g) return;
    if (this.resAsk(to)) this.resOk(to); // (28 Dec) short of the Resonance, and going all the same
    else if (!this.bossDoorAsk(to)) return;
    this.goMap(this.homeOf(to), this.map.id);
  },
  /** A boss takes this much of a blow (Broken: more; behind its wards: far less). */
  bossTaken(e) {
    let k = 1;
    if (e.brokenT > 0) k *= e.brokenTaken || BREAK.taken;
    if (e.mech && e.mech.kind === 'ward' && e.mech.ids.some((id) => { const w = this.enemyById(id); return w && !w.dead; })) k *= MECH.ward.taken;
    if (e.gauntlet) k *= this.gauntletDealt(e); // (the Echo Gauntlet's modifiers and the striker's boons: sim/gauntlet.js)
    return k;
  },

  /** After a blow has landed on a boss: the Break, the mechanic, its phase, and the fight's record. */
  bossStruck(e, dmg, opts) {
    if (e.dead || !(dmg > 0)) return;
    const p = this.player;
    // the fight's record, per hero (bossResult)
    const F = this.bossFightOf(p, e);
    if (F) { const k = opts.dot ? 'over time' : opts.basic ? 'basic' : opts.source || 'other'; F.by[k] = (F.by[k] || 0) + dmg; F.dealt += dmg; }
    if (e.hp <= 0) return; // (falling: nothing more starts)
    // the Break (not while Broken, nor behind wards: those are their own way in)
    if (!(e.brokenT > 0) && !(e.shiftT > 0) && !(e.mech && e.mech.kind === 'ward')) this.bossBreakAdd(e, ((e.brkFast || 1) * (p.gBoons && p.gBoons.includes('crusher') ? 1.4 : 1) * dmg) / (e.maxHp * BREAK.fill * (e.brkNeed || 1)));
    // gathering itself: this much breaks it
    if (e.mech && e.mech.kind === 'channel') {
      e.mech.got += dmg;
      if (e.mech.got >= e.mech.need) this.mechEnd(e, true);
    }
    // the second phase, and the signature mechanic at its marks
    const share = e.hp / e.maxHp;
    if (e.frenzy && !e.frenzied && share < 0.3) { e.frenzied = true; e.dmgMult = (e.dmgMult || 1) * 1.3; this.emit('enrage', { id: e.id }); } // (the Gauntlet's Frenzied)
    this.phaseCheck(e); // (2.16.8) phase bars: under 20% of the bar in play, the boss stops to change
    const M = BOSS_MECH[e.type];
    if (M && !e.mech && !e.lairHold && !(e.brokenT > 0) && !(e.shiftT > 0)) {
      e.mechDone = e.mechDone || 0;
      const marks = e.mechMarks || MECH_AT; // (the Gauntlet's Thrice-told: three)
      if (e.mechDone < marks.length && share <= marks[e.mechDone]) { e.mechDone++; this.mechStart(e, M); }
    }
  },

  /** (2.16.8) The bar in play under 20% of itself (and a bar after it): the boss stops to change. */
  phaseCheck(e) {
    const n = e.pb || (e.pb = phasesOf(e));
    if (n < 2 || e.shiftT > 0 || e.hp <= 0 || e.lairHold) return;
    const ph = e.ph || (e.ph = 1);
    if (ph >= n) return;
    if (barOf(e.hp, e.maxHp, n) > ph || barFrac(e.hp, e.maxHp, n) < PHASES.at) this.shiftStart(e, ph + 1);
  },
  shiftStart(e, to) {
    if (e.mech) this.mechEnd(e, true, true); // (its mechanic gives way to the change)
    e.shiftT = PHASES.dur; e.shiftTo = to; e.shiftLine = false;
    e.state = 'idle'; e.atk = null; e.moving = false;
    this.emit('bossShift', { id: e.id, name: e.def.name, to, of: e.pb, dur: PHASES.dur, x: e.x, z: e.z });
    this.bossLine(e, 'phase' + to, true); // the dialog: its line as it turns...
  },
  /** Each step of a change: the boss holds; halfway it speaks again; at the end, the phase its health is in. */
  stepShift(e, dt) {
    if (!(e.shiftT > 0)) return false;
    if (e.dead) { e.shiftT = 0; return false; }
    e.shiftT -= dt;
    if (!e.shiftLine && e.shiftT <= PHASES.dur - PHASES.line2) { e.shiftLine = true; this.bossLine(e, 'shift' + e.shiftTo, true); } // ...and its second
    if (e.shiftT > 0) return true;
    e.shiftT = 0;
    const n = e.pb, at = barOf(e.hp, e.maxHp, n);
    const now = Math.max(e.shiftTo, at);
    e.ph = now;
    const top = (e.maxHp * (n - now + 1)) / n; // the new phase on a bar of its own: what was left of the last one is gone
    if (e.hp > top) e.hp = top;
    const skipped = now - e.shiftTo; // phases burst through while it changed
    this.phaseEnter(e, now, skipped);
    if (now < n && barFrac(e.hp, e.maxHp, n) < PHASES.at) this.shiftStart(e, now + 1); // its new bar is already under 20%: on to the next
    else { e.state = 'chase'; e.aggro = true; }
    return false;
  },
  /** A boss enters phase `ph` (the phase's own rules: the final boss's new attacks; a Bossing 2.0 boss hits harder). */
  phaseEnter(e, ph, skipped = 0) {
    if (e.def.final) { e.phase = ph; e.rainCd = 0; e.collapseCd = 2; }
    else if (ph >= 2 && !e.p2) { e.p2 = true; e.dmgMult = (e.dmgMult || 1) * PHASE2.dmg; }
    this.emit(e.def.final ? 'bossPhase' : 'bossPhase2', { id: e.id, name: e.def.name, phase: ph, of: e.pb, skipped, x: e.x, z: e.z });
  },

  /** Fill a boss's Break gauge by `k` (1 is the whole of it). */
  bossBreakAdd(e, k) {
    if (e.dead || !e.def.boss || e.def.dummy || e.brokenT > 0 || e.lairHold) return;
    e.brk = Math.min(1, (e.brk || 0) + k);
    if (e.brk >= 1) this.bossBreak(e);
  },
  bossBreak(e) {
    e.brk = 0;
    e.brkN = (e.brkN || 0) + 1;
    e.brkNeed = Math.min(BREAK.growMax, (e.brkNeed || 1) * BREAK.grow);
    const longer = e.gauntlet && this.heroes.some((h) => h.player && h.player.gBoons && h.player.gBoons.includes('breaker')) ? 2 : 0; // (Long Break)
    e.brokenT = BREAK.dur + longer;
    this.stun(e, BREAK.dur + longer);
    for (const h of this.heroes) { const F = h.player && h.player.bossFight; if (F && F.id === e.id) F.breaks++; }
    if (e.gauntlet) for (const h of this.heroes) { const P = h.player; if (P && !P.dead && P.gBoons && P.gBoons.includes('rally')) P.hp = Math.min(P.stats.maxHp, P.hp + P.stats.maxHp * 0.2); } // (Rally)
    this.emit('bossBreak', { id: e.id, x: e.x, z: e.z, n: e.brkN, dur: BREAK.dur });
  },

  /** A parry on a boss fills its Break too. */
  bossParried(e, perfect) {
    if (!e.def.boss) return;
    const F = this.bossFightOf(this.player, e), p = this.player;
    if (F) { F.parries++; if (this.time - F.at <= FEAT.early) F.early = (F.early || 0) + 1; }
    const rip = e.gauntlet && p.gBoons && p.gBoons.includes('riposte'); // (Riposte)
    if (rip) p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * 0.04);
    this.bossBreakAdd(e, (perfect ? BREAK.perfect : BREAK.parry) * (e.parryBreak || 1) /* (2.103.3) a wall of the floors: sim/floors.js */ * (rip ? 2 : 1) * (e.brkFast || 1));
  },

  /** The record of this hero's fight with this boss (made at the first blow in its room, or anywhere for a boss). */
  bossFightOf(p, e) {
    if (!p || !e.def.boss || e.def.dummy) return null;
    if (!p.bossFight || p.bossFight.id !== e.id) p.bossFight = { id: e.id, type: e.type, at: this.time, by: {}, dealt: 0, heavy: 0, hits: 0, downs: 0, parries: 0, breaks: 0, map: this.map ? this.map.id : null, diff: e.hallDiff || e.lairDiff || 'normal' };
    return p.bossFight;
  },

  /** Whether a spot is clear of the room's doors (a hero sent there must not walk out of the fight). */
  clearOfDoors(x, z, r = 8) {
    const P = (this.map && this.map.portals) || [];
    return P.every((g) => !Number.isFinite(g.x) || dHypot(g.x - x, g.z - z) > r);
  },
  // ---- the signature mechanics
  mechStart(e, M) {
    const C = MECH[M.kind];
    this.removeTelegraph(e);
    if (M.kind === 'ward') {
      const ids = [];
      // (each ward turned round the boss until it stands clear of the doors: chasing one by a door walked heroes out of
      // the room mid-fight)
      for (let i = 0; i < C.n; i++) {
        const a0 = (i / C.n) * Math.PI * 2 + 0.5;
        let c = this.clampToArena(e.x + dCos(a0) * C.ring, e.z + dSin(a0) * C.ring, 2);
        for (let k = 1; k < 12 && !this.clearOfDoors(c.x, c.z); k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3; c = this.clampToArena(e.x + dCos(a) * C.ring, e.z + dSin(a) * C.ring, 2); }
        const w = this.spawnEnemy('boss_ward', { level: e.level, x: c.x, z: c.z });
        if (!w) continue;
        w.x = w.px = c.x; w.z = w.pz = c.z;
        w.maxHp = w.hp = Math.max(1, Math.round(e.maxHp * C.hp));
        w.exp = w.expValue = w.goldValue = 0; w.noLoot = true; w.summoner = e.id; w.state = 'idle';
        ids.push(w.id);
      }
      e.mech = { kind: 'ward', name: M.name, t: 0, ids };
    } else if (M.kind === 'haven') {
      // one circle of light, away from the boss (larger for a party)
      const heroes = this.heroes.filter((h) => !h.player.dead).length || 1;
      let a = this.rng() * Math.PI * 2, d = C.near + this.rng() * (C.far - C.near);
      let c = this.clampToArena(e.x + dCos(a) * d, e.z + dSin(a) * d, C.safe + 1);
      for (let k = 0; k < 12 && !this.clearOfDoors(c.x, c.z, C.safe + 4); k++) { a += 0.52; c = this.clampToArena(e.x + dCos(a) * d, e.z + dSin(a) * d, C.safe + 1); } // (never by a door: the light is where a hero runs)
      const safe = C.safe + C.perHero * (heroes - 1);
      const tele = { id: this.nextId++, kind: 'ring', x: c.x, z: c.z, dir: 0, radius: 60, inner: safe, t: 0, dur: C.warn, parryable: false, mech: true };
      this.telegraphs.push(tele);
      e.mech = { kind: 'haven', name: M.name, t: 0, dur: C.warn, x: c.x, z: c.z, safe, tele };
    } else {
      const tele = { id: this.nextId++, kind: 'ring', x: e.x, z: e.z, dir: 0, radius: C.ring, inner: C.ring - 0.8, t: 0, dur: C.dur, parryable: false, mech: true };
      this.telegraphs.push(tele);
      e.mech = { kind: 'channel', name: M.name, t: 0, dur: C.dur, got: 0, need: e.maxHp * C.need, tele };
    }
    e.state = e.mech.kind === 'ward' ? e.state : 'idle';
    this.emit('mechStart', { id: e.id, kind: M.kind, name: M.name, x: e.x, z: e.z, ...(e.mech.kind === 'haven' ? { sx: e.mech.x, sz: e.mech.z, safe: e.mech.safe } : {}), dur: e.mech.dur || 0 });
    if (M.say) this.emit('bossSay', { id: e.id, name: e.def.name, text: M.say });
  },

  /** A step of a boss's mechanic. True while it holds the boss (no attacks of its own). */
  stepMech(e, dt) {
    const S = e.mech;
    if (!S) return false;
    if (e.dead) { this.mechEnd(e, true, true); return false; }
    S.t += dt;
    if (S.tele) S.tele.t = S.t;
    e.mk = { k: S.kind, p: S.kind === 'channel' ? Math.min(1, S.got / S.need) : S.kind === 'ward' ? S.ids.filter((id) => { const w = this.enemyById(id); return w && !w.dead; }).length : 0, t: S.dur ? Math.max(0, S.dur - S.t) : 0, n: S.name };
    if (S.kind === 'ward') {
      if (!S.ids.some((id) => { const w = this.enemyById(id); return w && !w.dead; })) this.mechEnd(e, true);
      return false;
    }
    e.moving = false;
    if (S.t >= S.dur) this.mechEnd(e, false);
    return !!e.mech;
  },

  /** A mechanic over: `ok` (broken through, or its light reached) or not (the blow lands). */
  mechEnd(e, ok, quiet = false) {
    const S = e.mech;
    if (!S) return;
    e.mech = null; e.mk = null;
    if (e.state === 'idle') { e.state = 'chase'; e.aggro = true; } // (back to the fight: held still, it was left idle and never came out)
    if (S.tele) this.telegraphs = this.telegraphs.filter((t) => t !== S.tele);
    if (quiet) return;
    if (S.kind === 'ward' || S.kind === 'channel') {
      if (ok) { this.bossBreak(e); this.emit('mechEnd', { id: e.id, kind: S.kind, ok: true, name: S.name, x: e.x, z: e.z }); return; }
      // the great blow: everyone in the room
      for (const h of this.heroes) this.as(h, () => {
        const p = this.player;
        if (p.dead || dHypot(p.x - e.x, p.z - e.z) > 60) return;
        this.mechBlow = `${S.name}, not stopped`; try { this.takeDamage(p.stats.maxHp * MECH.channel.hurt, e, false); } finally { this.mechBlow = null; }
      });
      e.dmgMult = (e.dmgMult || 1) * MECH.channel.bolder;
      this.emit('mechEnd', { id: e.id, kind: S.kind, ok: false, name: S.name, x: e.x, z: e.z });
      return;
    }
    // the haven: outside the light, the blow lands
    let hurt = 0;
    for (const h of this.heroes) this.as(h, () => {
      const p = this.player;
      if (p.dead || dHypot(p.x - S.x, p.z - S.z) <= S.safe + p.radius * 0.5) return;
      hurt++;
      this.mechBlow = `${S.name}, outside the light`; try { this.takeDamage(p.stats.maxHp * MECH.haven.hurt, e, false); } finally { this.mechBlow = null; }
    });
    this.emit('mechEnd', { id: e.id, kind: 'haven', ok: !hurt, name: S.name, x: S.x, z: S.z });
  },

  // ---- lives
  /** A hero knocked out in a boss's room with a life left: back up in a moment, by the way in. True if so. */
  bossDown(p) {
    const realm = !!(this.delve && (this.delve.realm || this.delve.run /* (2.68.0) */) && this.delve.state !== 'done'); // (2.21.0) a Spirit Realm run: its own lives, for the whole run (sim/spirit.js)
    if (!realm) {
      if (!this.map || !bossRoom(this.map.id)) return false;
      if (!this.enemies.some((e) => e.def.boss && !e.dead) && !(this.gRun && this.gRun.phase !== 'done')) return false; // (no fight going on: home, as ever)
    }
    if (p.livesMap !== this.map.id) { p.livesMap = this.map.id; p.bossLives = LIVES.n; }
    if (p.bossFight) p.bossFight.downs++;
    this.featDown(); // (2.64.0)
    p.gFell = true; // (the Gauntlet's Momentum)
    p.bossLives = Math.max(0, (p.bossLives || 0) - 1);
    this.emit('bossLife', { left: p.bossLives, of: LIVES.n, recap: this.bossRecap(p) });
    if (p.bossLives <= 0) return false;
    p.bossRevive = true;
    return true;
  },
  /** (28 Dec) May a hero who is down get up on this map? Out in the world, yes; in a boss's room, while a life is left; in a run with its own rules, those rules say. */
  riseHere(p = this.player) {
    if (!p || !p.dead || this.mode !== 'explore' || this.trial || !this.map) return false;
    if (p.bossRevive) return true;
    const M = MAPS[this.map.id];
    return !!M && !M.bossOnly && !M.safe && !this.instanced() && !this.delve && !this.gRun;
  },
  /** Up again out in the world, at the way in. */
  fieldRise(p) {
    p.upHere = false; p.dead = false; p.reviveT = 0; p.hp = p.stats.maxHp;
    const g = this.map.portals && this.map.portals.find((q) => !q.door), k = g ? 1 - 5.5 / Math.max(6, dHypot(g.x, g.z)) : 0;
    p.x = p.px = g ? g.x * k : 0; p.z = p.pz = g ? g.z * k : 0;
    p.moveTarget = null; p.targetId = null;
    if (this.pushOut) this.pushOut(p, p.radius);
    p.arriveT = 1.5; p.arriveAt = this.time;
    this.emit('respawn');
  },
  /** Up again in the boss's room (the way in), whole. */
  bossRise(p) {
    const fx = p.x, fz = p.z;
    p.bossRevive = false;
    p.dead = false;
    this.loneWatch(); // (2.65.0)
    p.hp = p.stats.maxHp;
    const g = this.map.portals && this.map.portals[0];
    const k = g ? 1 - 5.5 / Math.max(6, dHypot(g.x, g.z)) : 0;
    p.x = p.px = g ? g.x * k : 0;
    p.z = p.pz = g ? g.z * k : 0;
    p.moveTarget = null; p.targetId = null;
    if (this.delve && this.delve.run) this.runRise(p); // (2.68.0) ahead of the dark
    if (this.map.dun) { const at = this.clampToArena(fx, fz, p.radius); p.x = p.px = at.x; p.z = p.pz = at.z; } // (2.107.0) a floor's rooms: where they fell
    if (this.pushOut) this.pushOut(p, p.radius);
    p.arriveT = 1.5; p.arriveAt = this.time;
    this.emit('bossRise', { x: p.x, z: p.z, left: p.bossLives });
  },

  /** A boss has fallen: each hero who fought it gets their result (and their best on this hero). */
  bossResult(e) {
    this.clutchCheck(e); // (2.65.0) sim/pings.js
    if (e.gauntlet || e.realmBoss) { for (const h of this.heroes) if (h.player && h.player.bossFight && h.player.bossFight.id === e.id) h.player.bossFight = null; return; } // (the Gauntlet has its own end; (2.21.0) so has the Spirit Realm: its heart is a share of a boss, so its fall is no best time against that boss and no bounty)
    for (const h of this.heroes) this.as(h, () => {
      const p = this.player, F = p.bossFight;
      if (!F || F.id !== e.id) return;
      p.bossFight = null;
      const secs = Math.max(1, this.time - F.at);
      const grade = gradeOf(F.downs, F.heavy);
      const best = p.bossBest || (p.bossBest = {});
      const key = e.type + (F.diff && F.diff !== 'normal' ? ':' + F.diff : '');
      const was = best[key];
      const nb = !was || secs < was.t;
      const gradeBetter = !was || 'SABCD'.indexOf(grade) < 'SABCD'.indexOf(was.g || 'D');
      best[key] = { t: nb ? Math.round(secs * 10) / 10 : was.t, g: gradeBetter ? grade : was.g, n: ((was && was.n) || 0) + 1 };
      const parts = Object.entries(F.by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, Math.round((100 * v) / Math.max(1, F.dealt))]);
      // the day's Boss Bounty: this boss, grade A or better, once a day
      let bounty = null;
      const day = this.bountyDay();
      if (bountyFor(day, p.level, bossLevels()) === e.type && !(p.bounty && p.bounty.day === day) && BOUNTY.grades.includes(grade)) {
        const gold = Math.round(BOUNTY.gold * Math.max(1, e.level || 1));
        p.bounty = { day, boss: e.type };
        p.tickets = (p.tickets || 0) + BOUNTY.shards;
        p.gold = (p.gold || 0) + gold;
        bounty = { shards: BOUNTY.shards, gold };
      }
      this.emit('bossResult', { id: e.id, boss: e.type, name: e.def.name, secs: Math.round(secs * 10) / 10, grade, downs: F.downs, lives: LIVES.n, heavy: F.heavy, hits: F.hits, parries: F.parries, breaks: F.breaks, parts, best: best[key].t, newBest: nb && !!was, first: !was, diff: F.diff, room: bossRoom(F.map), bounty, feat: this.featBoss(e, F, grade, bossRoom(F.map)) /* (2.64.0) sim/feats.js */ });
    });
  },
  /** The day (UTC) the bounty is for (as the Boss Hall reads its day). */
  bountyDay() { return this.bountyDayNow != null ? this.bountyDayNow : Math.floor(Date.now() / 86400000); },
  /** A blow taken by the hero, for the fight's record. */
  bossHitTaken(p, dmg, src = null) {
    const boss = src && src.def ? (src.def.boss ? src : src.summoner != null ? this.enemyById(src.summoner) : null) : null;
    const F = boss && boss.def && boss.def.boss && (!p.bossFight || p.bossFight.id !== boss.id) && !(p.bossFight && this.time - p.bossFight.at < 1) ? this.bossFightOf(p, boss) : p.bossFight; // (struck first, before striking: the fight starts there too)
    if (!F || !(dmg > 0)) return;
    F.hits++;
    if (dmg >= p.stats.maxHp * HEAVY) F.heavy++;
    // (2.16.0) the last blows taken, for the knock-out's line: who, what it looked like (as a player saw it), how hard
    const e = src && src.def ? src : null, O = this.blowWas, late = !!(O && (O.proj || O.lock != null)), A = e && !late && e.atk;
    const who = e ? (e.def.boss ? e.def.name : e.summoner != null ? `${(this.enemyById(e.summoner) || e).def.name}'s ${e.def.name}` : e.def.name) : '';
    const look = this.mechBlow ? this.mechBlow : A ? `${A.parryable ? 'a parryable' : 'a red'} ${A.shape === 'circle' ? 'circle' : A.shape === 'cone' ? 'cone' : A.shape === 'line' ? 'line' : A.shape === 'ring' ? 'ring' : A.shape === 'shot' ? 'shot' : 'blow'}` : O && O.proj ? `${O.parryable !== false ? 'a parryable' : 'a red'} shot` : O && O.parryable !== false ? 'a parryable blow' : O && O.src ? 'a red circle on the ground' : ''; // (2.102.1) one that lands when the boss is already at its next: a shot in the air, a circle on the ground. It said only the name
    (F.last = F.last || []).push({ t: this.time, who, look, red: !this.mechBlow && (A ? !A.parryable : !!(O && O.src && O.parryable === false)), mech: !!this.mechBlow, dmg: Math.round(dmg), pct: Math.round((100 * dmg) / Math.max(1, p.stats.maxHp)) });
    if (F.last.length > 4) F.last.shift();
  },
  /** (2.16.0) What knocked a hero out: the blows of the last 5 seconds, and a word on reading them. */
  bossRecap(p) {
    const L = ((p.bossFight && p.bossFight.last) || []).filter((x) => this.time - x.t <= 5);
    if (!L.length) return null;
    const reds = L.filter((x) => x.red).length;
    return { blows: L.map(({ who, look, dmg, pct }) => ({ who, look, dmg, pct })), tip: L.some((x) => x.mech) ? 'mech' : reds * 2 >= L.length && reds ? 'red' : L.some((x) => x.look.startsWith('a parryable')) ? 'parry' : '' };
  },
};

// what they say as the second phase begins (bosses with lines of their own for it keep theirs)
for (const [type, M] of Object.entries(BOSS_MECH)) {
  const L = BOSS_LINES[type] || (BOSS_LINES[type] = {});
  if (!L.phase2) L.phase2 = M.say;
}
/** (2.16.8) The second line of each phase change's dialog, spoken halfway through it (the first is its phase line). */
export const SHIFT_LINES = {
  boss: { shift2: 'Recount. From the beginning. Slowly.' },
  boss2: { shift2: 'Hold still. This will only take the rest of you.' },
  boss3: { shift2: 'Sleep. The stars will sing you down.', shift3: 'Come closer. Closer. Into my arms.' },
  herald: { shift2: 'The reading continues! The second scroll!' },
  far_lampcalls: { shift2: 'The dark is coming. Only I am bright.' },
  far_heartwood: { shift2: 'Every ring of me remembers an axe.' },
  far_namecaller: { shift2: 'Two syllables left. Then you belong to me.' },
  far_stareater: { shift2: 'Hungry. Still so hungry.' },
  far_otherself: { shift2: 'Which of us is the reflection now?' },
  far_aurel: { shift2: 'Everything I touch is mine. Let me touch you.' },
  far_stairwarden: { shift2: 'The stairs go down as well, climber.' },
  far_oldwant: { shift2: 'Small wants grow. Watch them grow.' },
  cinder: { shift2: 'The fire is only now awake.' },
  undertow: { shift2: 'The water forgets all names. Even thine.' },
  rootmother: { shift2: 'Hush, little ones. Mother is still here.' },
  choir: { shift2: 'The second verse is always the loudest.' },
  stillness: { shift2: 'Now. Not a single sound.' },
  bh_lantern: { shift2: 'A ship in the dark! Light them all!' },
  bh_grindstone: { shift2: 'Faster. The grain will not wait.' },
  bh_hollowmaw: { shift2: 'The water is cold. You will get used to it.' },
  bh_sablewing: { shift2: 'Wings over the last light. Watch it gutter.' },
  bh_vaelmor: { shift2: 'The wall stands! The wall always stands!' },
  bh_hollowcrown: { shift2: 'Kneel. Your king is not finished.' },
};
for (const [type, X] of Object.entries(SHIFT_LINES)) Object.assign(BOSS_LINES[type] || (BOSS_LINES[type] = {}), X);

/**
 * (2.16.0) What a boss run keeps when the server moves a hero to another copy of the world (src/net/shards.js carry):
 * a Boss Hall run, an Echo Gauntlet run and the lives left in a boss's room. Each copy keeps its own clock, so the
 * Boss Hall's time limit goes over as the time left. Before this a hero who went into a Boss Hall online arrived with
 * no run: no time limit, no difficulty and no pay.
 */
export function runOf(p, now) {
  const r = {};
  if (p.hallRun) r.hallRun = Object.assign({}, p.hallRun, { left: p.hallRun.until > 0 ? Math.max(1, p.hallRun.until - now) : 0 });
  if (p.lairWant) r.lairWant = { type: p.lairWant.type, diff: p.lairWant.diff, left: Math.max(1, p.lairWant.until - now) }; // (2.107.3) the difficulty chosen in the Bosses window: lost on the way, online, and the door stone asked again
  if (p.roomRun) r.roomRun = { map: p.roomRun.map, left: Math.max(1, p.roomRun.until - now) }; // (2.77.4)
  for (const k of ['hallFrom', 'gEnter', 'gBoons', 'gMomentum', 'bossLives', 'livesMap']) if (p[k] != null) r[k] = p[k];
  return r;
}
/** Put a carried run back on a hero arriving in another copy (whose clock reads `now`). */
export function runOn(p, r, now) {
  if (!r || typeof r !== 'object') return;
  if (r.hallRun && typeof r.hallRun.id === 'string') {
    const { left, ...run } = r.hallRun;
    p.hallRun = Object.assign(run, { until: left > 0 ? now + left : 0 });
  }
  if (r.lairWant && typeof r.lairWant.type === 'string' && ['easy', 'normal', 'hard', 'nightmare'].includes(r.lairWant.diff) && r.lairWant.left > 0) p.lairWant = { type: r.lairWant.type, diff: r.lairWant.diff, until: now + Math.min(90, r.lairWant.left) };
  if (r.roomRun && typeof r.roomRun.map === 'string' && r.roomRun.left > 0) p.roomRun = { map: r.roomRun.map, until: now + Math.min(ROOM_TIME, r.roomRun.left) };
  if (typeof r.hallFrom === 'string') p.hallFrom = r.hallFrom;
  if (r.gEnter && typeof r.gEnter === 'object') p.gEnter = { week: Number(r.gEnter.week) || 0, from: String(r.gEnter.from || 'town'), depth: Math.max(1, Math.min(10, Math.floor(Number(r.gEnter.depth)) || 1)) };
  if (Array.isArray(r.gBoons)) p.gBoons = r.gBoons.filter((b) => typeof b === 'string').slice(0, 12);
  if (Number.isFinite(r.gMomentum)) p.gMomentum = r.gMomentum;
  if (Number.isFinite(r.bossLives)) p.bossLives = Math.max(0, Math.min(LIVES.n + 6, r.bossLives));
  if (typeof r.livesMap === 'string') p.livesMap = r.livesMap;
}
