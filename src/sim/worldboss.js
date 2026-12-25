// (2.20.0) The World Boss: one boss a week that the whole server wears down together.
//
// Ko Ko, 22 December 2026, asked what content to add before a night's work: "Party dungeon, Collections, New bosses or
// areas, Weekly world boss"; and earlier that night: "i feel live service is more fun as players can compare their
// progress to other players". The game had many bosses to race each other on (the Gauntlet's board, the Nightmare
// Board); it had nothing every player pushes on together. This is that:
//
// - Each week the Echo Ring remembers one boss greater than it ever was: a Great Echo (worldBossOf: the same for
//   everyone, seeded by the week). It stands in the Ring's room, at the hero's own level, with far more health than
//   one hero can take off it (WORLD.bars times a Gauntlet floor's), and it is never beaten in one fight.
// - A fight is a strike: WORLD.secs seconds, five lives. What you take off it is counted in points: 100 for every
//   Gauntlet floor's worth of health (so a hero of level 40 and one of level 200 count alike: an even field).
// - WORLD.strikes strikes a day count. Your week's points open three chests of your own (WORLD.tiers).
// - Everyone's points go into one pool on the server world (game-server/accounts.mjs worldPool): its goal grows with
//   the number of players who struck (WORLD.goalPer each), so two friends can fell it and so can two hundred. When
//   the pool is full the boss is felled for the week, and everyone who gave at least WORLD.minShare takes its chest.
//   Alone (no server world), the pool is the hero's own.
// - It pays starglass shards and prisms, as the Gauntlet and the bosses do. Nothing is sold, and no chance box.
import { ENEMIES } from './defs.js';
import { BOSS_MECH, LIVES } from './bossing.js';
import { G_POOL, G_TUNE, GAUNTLET, gLowHp } from './gauntlet.js';
import { dayOf } from './bosshall.js';
import { huntWeek } from './breach.js';

export const WORLD = {
  secs: 150, // a strike's length
  bars: 60, // its health, in Gauntlet floors' worth: nobody takes that off in one strike
  strikes: 3, // a day
  minLevel: GAUNTLET.minLevel,
  goalPer: 1200, // the pool's goal for each player who has struck (about two days of an average hero's strikes)
  minShare: 100, // points given, to take the felled chest
  tiers: [300, 900, 1800], // a hero's own week
  // what each chest holds: starglass shards and prisms (a Wishglass in the last, from level 100; a Dull Prism before)
  pay: [{ shards: 10 }, { shards: 20, prism: 1 }, { shards: 30, prism: 1, glass: 1 }],
  felled: { shards: 25, prism: 2 },
};

function stream(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
/** This week's World Boss: one of the bosses the Gauntlet draws from, the same for everyone. */
export function worldBossOf(week) {
  const r = stream(week * 104729 + 3);
  r();
  return G_POOL[Math.floor(r() * G_POOL.length)] || G_POOL[0];
}
export const worldBossName = (week) => `${ENEMIES[worldBossOf(week)].name}, the Great Echo`;
/** A hero's record: { week, pts, best, day, used, claimed, felled, chests, fells }. `claimed`: how many of its own chests are taken. */
export function cleanWorldBoss(raw) {
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  // (2.20.3) `chests` and `fells`: chests of its own opened and felled chests taken, in all the weeks there have been
  // (for the titles, sim/titles.js); a new week leaves them as they are
  return { week: n(raw && raw.week, 1e6), pts: n(raw && raw.pts, 1e7), best: n(raw && raw.best, 1e6), day: n(raw && raw.day, 1e7), used: n(raw && raw.used, 99), claimed: n(raw && raw.claimed, WORLD.tiers.length), felled: !!(raw && raw.felled), chests: n(raw && raw.chests, 1e6), fells: n(raw && raw.fells, 1e6) };
}
/** The record as it stands in week `week` on day `day`: a new week starts everything over, a new day the strikes. */
export function wbNow(raw, day, week) {
  const r = cleanWorldBoss(raw);
  if (r.week !== week) { r.week = week; r.pts = 0; r.best = 0; r.claimed = 0; r.felled = false; r.day = day; r.used = 0; }
  if (r.day !== day) { r.day = day; r.used = 0; }
  return r;
}
/** How many of its own chests a week's points have opened. */
export const worldTier = (pts) => WORLD.tiers.filter((t) => pts >= t).length;
/** The pool a hero is part of: the server world's when it gave one for this week, else the hero's own. */
export const worldPool = (shared, rec) => (shared && shared.week === rec.week && shared.goal > 0 ? { week: rec.week, total: Math.max(shared.total | 0, rec.pts), goal: shared.goal | 0, heroes: shared.heroes | 0 } : { week: rec.week, total: rec.pts, goal: WORLD.goalPer, heroes: 1 });

export const worldBossMethods = {
  /** The day now, as the Boss Hall counts it (`wbDayNow`: a test's own day). */
  wbDay() {
    return this.wbDayNow != null ? this.wbDayNow : dayOf(Date.now()); // (as the Boss Hall reads the day)
  },
  /** The hero's record as of now. */
  wbRec() {
    const p = this.player;
    return (p.worldBoss = wbNow(p.worldBoss, this.wbDay(), this.gWeek()));
  },
  /** A strike at the World Boss (from the Echo Ring in Haven). */
  enterWorldBoss() {
    const p = this.player;
    if (this.mode !== 'explore' || this.trial) return;
    if (!this.map || !(this.map.safe || this.inTown(p))) return this.emit('gRefused', { why: 'town' });
    if (p.level < WORLD.minLevel) return this.emit('gRefused', { why: 'level', level: WORLD.minLevel });
    const rec = this.wbRec();
    if (rec.used >= WORLD.strikes) return this.emit('gRefused', { why: 'strikes', n: WORLD.strikes });
    p.gEnter = { week: rec.week, from: this.map.id, depth: 1, world: true };
    p.gBoons = [];
    p.gMomentum = 0;
    p.livesMap = 'gauntlet'; p.bossLives = LIVES.n;
    this.goMap('gauntlet', null);
  },
  /** The World Boss's run, begun by the first hero through (sim/gauntlet.js gauntletTick). */
  wbRun(week) {
    return { world: true, plan: { week, floors: [worldBossOf(week)], mods: [] }, depth: 1, mods: [], floor: 0, at: this.time, next: this.time + GAUNTLET.rest, phase: 'rest', bossId: null, floorAt: 0, until: this.time + GAUNTLET.rest + WORLD.secs, splits: [], barHp: 1, dealt: null };
  },
  /** Its health: a Gauntlet floor's (fitted for a hero of that level), WORLD.bars times over. */
  wbSize(e, type) {
    const R = this.gRun, G = G_TUNE[type] || [1, 1];
    const low = gLowHp(type, e.level, true); // (a bar is fitted at every level: gauntlet.js G_LOW.even)
    R.barHp = low != null ? low : Math.max(1, Math.round(e.maxHp * G[0]));
    e.maxHp = e.hp = R.barHp * WORLD.bars;
    e.dmgMult = (e.dmgMult || 1) * G[1];
    e.worldBoss = true;
    // its mechanic comes with every bar taken off it for the first eight (on its own marks it would never come: no
    // strike reaches three quarters of this health)
    e.mechMarks = Array.from({ length: 8 }, (_, i) => 1 - (i + 1) / WORLD.bars);
  },
  /** What this hero has taken off it, in points (100 a Gauntlet floor's worth). */
  wbPoints() {
    const R = this.gRun;
    if (!R || !R.world) return 0;
    const pid = this.cur ? this.cur.pid : 0;
    const boss = this.enemies.find((e) => e.id === R.bossId);
    const dealt = R.dealt ? R.dealt[pid] || 0 : (boss && boss.dmgBy && boss.dmgBy[pid]) || 0;
    return Math.max(0, Math.round((dealt / R.barHp) * 100));
  },
  /** One hero's strike is over (the clock, their lives, or they left): their points, on their week. */
  wbRecord(won, why = '') {
    const R = this.gRun, p = this.player;
    if (!p.gEnter) return;
    const fought = !!(R && R.world && R.bossId != null);
    const pts = fought ? this.wbPoints() : 0;
    p.gEnter = null; p.gBoons = []; p.gOffer = null;
    if (!fought) return; // left before it stood up: no strike used
    const rec = this.wbRec();
    rec.used++;
    rec.pts += pts;
    const best = pts > rec.best;
    if (best) rec.best = pts;
    const before = worldTier(rec.pts - pts), tier = worldTier(rec.pts);
    this.emit('wbEnd', { name: worldBossName(rec.week), why, pts, bars: Math.round(pts) / 100, total: rec.pts, best, tier, opened: tier > before, left: Math.max(0, WORLD.strikes - rec.used), next: WORLD.tiers[tier] || 0, week: rec.week });
  },
  /** Take what is owed: 'tier' (every chest of the hero's own that its points have opened), or 'felled' (the pool's). */
  wbClaim(what) {
    const p = this.player, rec = this.wbRec();
    const give = (pay) => {
      if (pay.shards) p.tickets = (p.tickets || 0) + pay.shards;
      if (pay.prism) this.giveCube('prism', pay.prism, true);
      if (pay.glass) this.giveCube(p.level >= 100 ? 'wishglass' : 'prism', pay.glass, true);
    };
    if (what === 'tier') {
      const tier = worldTier(rec.pts);
      if (rec.claimed >= tier) return;
      const got = { shards: 0, prism: 0, glass: 0 };
      for (let i = rec.claimed; i < tier; i++) { give(WORLD.pay[i]); for (const k in WORLD.pay[i]) got[k] += WORLD.pay[i][k]; }
      rec.chests += tier - rec.claimed;
      rec.claimed = tier;
      this.emit('wbClaimed', { what, tier, ...got, glassIs: p.level >= 100 ? 'Wishglass' : 'Dull Prism' });
    } else if (what === 'felled') {
      const pool = worldPool(this.wbShared, rec);
      if (rec.felled || pool.total < pool.goal || rec.pts < WORLD.minShare) return;
      give(WORLD.felled);
      rec.felled = true;
      rec.fells++;
      this.emit('wbClaimed', { what, tier: 0, shards: WORLD.felled.shards, prism: WORLD.felled.prism, glass: 0, glassIs: '' });
    }
  },
};

// its mechanic's words, where a page wants them (the Ring's window)
export const worldBossKind = (week) => (BOSS_MECH[worldBossOf(week)] || {}).kind || '';
export const worldWeek = (ms) => huntWeek(ms);
