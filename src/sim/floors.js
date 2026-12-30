// (30 December 2026, not open yet: CONFIG.FLOORS) The floors: one short fight each, a clock, three stars, a small wall every fifth and a big one every tenth (docs/design/tower.md). Ko Ko: "a dungeon type system where
// there is a time limit to clear for max stars for many different floors ... with a leaderboard"; "i want there to be walls for players to hit and strive to overcome. likely every 10 levels (big wall) or 5 levels
// (small wall)"; "it is fine for players to crush the early ones, that is their reward". So a floor's strength is its own and never moves with the hero. A floor is a run of the Spirit Realm with one hall (`delve.floor`).
import { ENEMIES } from './defs.js';
import { dCos, dSin } from './dmath.js';
import { G_POOL, G_TUNE, gLowHp } from './gauntlet.js';
import { SPIRIT, spiritFoes } from './spirit.js';
import { ELITE } from './endgame.js';

export const FLOORS = {
  n: 50, rise: 40, from: 30, to: 200, // the first forty climb from level 30 to 200; the last ten stay at 200 and only grow harder
  limit: { pack: 120, keepers: 150, small: 180, big: 240 }, // seconds
  stars: [0.7, 0.45], // of the clock: two stars, three
  wall: { parry: 2, broken: 1.9 }, // at a wall a parry fills the Break this many times as fast, and a Broken boss takes this much (1.3 elsewhere): hands are the other way through, beside strength
  aim: { pack: 0.55, keepers: 0.6, small: 1, big: 1.3 }, // what a middling hero of the floor's own level needs of it (tools/floorfit.mjs): a wall asks for more than that hero has
  late: 0.12, // and past the fortieth each floor asks this much more again: the last ten are for those who have everything
};
export const floorLevel = (n) => (n >= FLOORS.rise ? FLOORS.to : FLOORS.from + Math.round(((n - 1) * (FLOORS.to - FLOORS.from)) / (FLOORS.rise - 1)));
export const floorKind = (n) => (n % 10 === 0 ? 'big' : n % 5 === 0 ? 'small' : n % 5 === 4 ? 'keepers' : 'pack');
/** What a middling hero of the floor's level needs of its clock. */
export const floorAim = (n) => FLOORS.aim[floorKind(n)] * (1 + FLOORS.late * Math.max(0, n - FLOORS.rise));
export const floorLimit = (n) => FLOORS.limit[floorKind(n)];
export const floorStars = (n, secs) => { const k = secs / floorLimit(n); return k > 1 ? 0 : k <= FLOORS.stars[1] ? 3 : k <= FLOORS.stars[0] ? 2 : 1; };
/**
 * An ordinary floor is wave after wave of the level's own enemies, never a few with a boss's health: with those, a skill that takes a share of what is left (the Assassin's, the Soulstitcher's thread) ended a floor in a
 * fifth of the time the middle path needed, and others took twice it (measured 30 December 2026). The next wave comes when most of the last is down, so whoever sweeps well is never made to wait.
 */
export const WAVES = { pack: { n: 7, count: 9, next: 3 }, keepers: { n: 4, keep: 2, count: 4, next: 1 } };
/** What is odd about an ordinary floor: one thing each. */
export const TWISTS = {
  1: { id: 'waves', name: 'One after another', say: 'The next lot come when most of the last are down.' },
  2: { id: 'banner', name: 'The bannerman', say: 'One in each wave glows gold. While he stands, the others take a quarter of the damage.' },
  3: { id: 'swift', name: 'Fast on their feet', say: 'They run faster and strike sooner.' },
  4: { id: 'keepers', name: 'The keepers', say: 'Two strong ones in every wave.' },
  6: { id: 'together', name: 'All or none', say: 'Whoever falls gets up again after eight seconds, unless they have all fallen.' },
  7: { id: 'volatile', name: 'They burst', say: 'Step away from each one as it falls.' },
  8: { id: 'shielded', name: 'Shields up', say: 'Every one has a shield. A parry breaks it at once.' },
  9: { id: 'keepers', name: 'The keepers\' guard', say: 'Two strong ones in every wave, and a bannerman with them.' },
};
export const floorTwist = (n) => TWISTS[n % 10] || null;
const POOL = G_POOL.filter((t) => !/^bh_/.test(t)); // (the Boss Hall's six are met there)
export const floorBoss = (n) => (n % 5 ? null : POOL[(n / 5 - 1) % POOL.length]);
// @floor-fit (tools/floorfit.mjs rewrites from here to the end marker): each floor's [health, damage]
export const FLOOR_FIT = { 1: [2.85, 1], 2: [1.25, 1], 3: [4.17, 1], 4: [4.91, 1], 5: [3.15, 1], 6: [1.34, 1], 7: [2.07, 1], 8: [1.61, 1], 9: [2.68, 1], 10: [5.63, 1], 11: [5.18, 1], 12: [1.99, 1], 13: [2.4, 1], 14: [8.79, 1], 15: [3.29, 1], 17: [3.69, 1], 18: [4.39, 1], 19: [5.16, 1], 20: [8.31, 1], 21: [2.82, 1], 23: [2.57, 1], 24: [9.11, 1], 25: [4.35, 1], 27: [5.66, 1], 28: [2.56, 1], 29: [4.22, 1], 30: [7.61, 1], 31: [8.21, 1], 32: [3.79, 1], 33: [3.78, 1], 34: [10.4, 1], 35: [5.27, 1], 36: [3.44, 1], 37: [5.12, 1], 38: [2.87, 1], 39: [15.8, 1], 40: [18.7, 1], 41: [26.9, 1], 42: [11.5, 1], 43: [25.6, 1], 44: [65, 1], 45: [15.1, 1], 46: [20.8, 1], 47: [42.2, 1], 48: [29.6, 1], 49: [46.3, 1], 50: [35.7, 1] };
// @floor-fit-end
/** One floor in words, for a list: what stands there. */
export const floorSays = (n) => { const k = floorKind(n), T = floorTwist(n); return k === 'big' ? 'Big wall' : k === 'small' ? 'Small wall' : T.name; };
export const floorFit = (n) => FLOOR_FIT[n] || [1, 1];

export const floorMethods = {
  /** Into floor `n` (the party's leader; what opens a floor is for whoever asks). */
  enterFloor(n) {
    const D = this.delve; if (!(D && D.floor) && this.spiritWhy(this.player)) return false; // (from a floor, into another)
    const from = D && D.floor ? D.from : this.map.id;
    n = Math.max(1, Math.min(FLOORS.n, Math.floor(Number(n) || 1)));
    this.goMap('delve', from, { delve: this.floorRun(n, from) });
    return true;
  },
  floorRun(n, from) { const seed = Math.floor(this.rng() * 1e9); return { realm: true, floor: n, tier: n, rooms: 1, room: 0, route: [floorBoss(n) ? 4 : (n - 1) % 4], seed, state: 'fight', wait: 0, clock: 0, limit: floorLimit(n), lvl: floorLevel(n), heroes: this.heroes.length, from, boss: floorBoss(n), kills: 0 }; },
  floorSpawn() {
    const D = this.delve, n = D.floor, [hp, dmg] = floorFit(n), T = floorTwist(n), rng = this.streamRng('floor', n * 7 + 1), bt = D.boss || POOL[n % POOL.length];
    for (const h of this.heroes) if (h.player) { h.player.livesMap = 'delve'; h.player.bossLives = SPIRIT.lives; h.player.bossRevive = false; }
    D.boss0 = gLowHp(bt, D.lvl); // a boss's health at this level: what everything here is a share of
    if (D.boss0 == null) { const q = this.spawnEnemy(bt, { x: 0, z: 0, level: D.lvl }); D.boss0 = q ? Math.round(q.maxHp * (G_TUNE[bt] || [1])[0]) : 1; if (q) { this.enemies = this.enemies.filter((x) => x !== q); this.events = this.events.filter((ev) => !(ev.type === 'spawn' && ev.id === q.id)); } }
    D.foes = spiritFoes(D.lvl).types; D.rng = rng;
    if (D.boss) {
      const e = this.spawnEnemy(D.boss, { x: 0, z: 8, level: D.lvl }); if (!e) return;
      e.x = e.px = 0; e.z = e.pz = 8; e.maxHp = e.hp = Math.max(1, Math.round(D.boss0 * hp)); e.dmgMult = (e.dmgMult || 1) * (G_TUNE[D.boss] || [1, 1])[1] * dmg;
      e.home = { x: 0, z: 8 }; e.aggro = true; e.realm = true; e.realmBoss = true; e.parryBreak = FLOORS.wall.parry; e.brokenTaken = FLOORS.wall.broken; e.noLoot = true; e.exp = e.expValue = e.goldValue = 0; // (as the Blade's heart: its fall is the floor's end and nothing else)
    } else { const V = WAVES[floorKind(n)]; D.wave = 0; D.waves = V.n; this.floorWave(); }
    this.emit('floorStart', { n, level: D.lvl, limit: D.limit, twist: T && T.name, say: T && T.say, boss: D.boss && ENEMIES[D.boss] ? ENEMIES[D.boss].name : '', wall: D.boss ? floorKind(n) : '' });
  },
  floorWave() {
    const D = this.delve, V = WAVES[floorKind(D.floor)], T = floorTwist(D.floor), had = new Set(this.enemies.map((e) => e.id)); D.wave++; D.down = [];
    if (V.keep) this.floorPack(V.keep, 1); this.floorPack(V.count, 0);
    if (T.id === 'banner' || D.floor % 10 === 9) { const mine = this.enemies.filter((e) => e.realm && !e.dead && !had.has(e.id)), b = mine.find((e) => !e.elite) || mine[0]; if (b) { b.banner = true; b.maxHp = b.hp = b.maxHp * 2; b.radius *= 1.15; for (const e of mine) if (e !== b) e.floorGuard = b.id; } }
    this.emit('floorWave', { n: D.wave, of: D.waves });
  },
  /** `count` of the level's own enemies in a ring; `keep`: strong ones, with so many tricks. */
  floorPack(count, keep) {
    const D = this.delve, n = D.floor, [hp, dmg] = floorFit(n), T = floorTwist(n);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + D.rng() * 0.6, c = this.clampToArena(dCos(a) * (6 + D.rng() * 9), dSin(a) * (6 + D.rng() * 9), 1.5), e = this.spawnEnemy(D.foes[Math.floor(D.rng() * D.foes.length)], { x: c.x, z: c.z, level: D.lvl });
      if (!e) continue;
      e.x = e.px = c.x; e.z = e.pz = c.z; e.maxHp = e.hp = Math.max(1, Math.round(D.boss0 * SPIRIT.packShare * hp)); e.dmgMult = (e.dmgMult || 1) * SPIRIT.crowd * dmg;
      if (keep) this.makeElite(e, keep); else if (['swift', 'volatile', 'shielded'].includes(T.id)) { e.elite = [T.id]; e.swift = T.id === 'swift'; e.dmgMult *= ELITE.dmg; if (T.id === 'shielded') e.shield = e.maxShield = Math.round(e.maxHp * 0.4); } // (one trick, an ordinary body)
      e.expValue = (e.expValue || 0) * SPIRIT.exp; e.goldValue = Math.round((e.goldValue || 0) * SPIRIT.exp); e.home = null; e.aggro = true; e.realm = true;
    }
  },
  floorStep(dt) {
    const D = this.delve; if (D.state === 'done') return; D.clock += dt; const T = floorTwist(D.floor), up = this.enemies.filter((e) => e.realm && !e.dead);
    if (D.clock >= D.limit) return this.floorEnd(false);
    if (D.waves && D.wave < D.waves && up.length <= (T.id === 'together' ? 0 : WAVES[floorKind(D.floor)].next)) return this.floorWave();
    if (T && T.id === 'together' && up.length) { D.down = D.down || []; for (const e of this.enemies) if (e.realm && e.dead && !e.gotUp && !D.down.some((q) => q.id === e.id)) D.down.push({ id: e.id, type: e.type, x: e.x, z: e.z, hp: e.maxHp, dm: e.dmgMult, at: this.time + 8 });
      for (const q of D.down) if (!q.done && this.time >= q.at) { q.done = true; const e = this.spawnEnemy(q.type, { x: q.x, z: q.z, level: D.lvl }); if (e) { e.x = e.px = q.x; e.z = e.pz = q.z; e.maxHp = q.hp; e.hp = Math.round(q.hp * 0.5); e.dmgMult = q.dm; e.expValue = e.goldValue = 0; e.noLoot = true; e.home = null; e.aggro = true; e.realm = true; this.emit('floorUp', { id: e.id, x: e.x, z: e.z }); } } }
    if (!up.length) this.floorEnd(true);
  },
  floorEnd(won) {
    const D = this.delve, secs = Math.round(D.clock * 10) / 10; D.state = 'done'; D.won = won;
    if (!won) for (const e of this.enemies) if (e.realm && !e.dead) { e.dead = true; e.hp = 0; e.noLoot = true; e.deadT = 0; }
    for (const h of this.heroes) this.as(h, (p) => { if (won) this.safeArrive(p); this.emit('floorEnd', { won, n: D.floor, secs, stars: won ? floorStars(D.floor, secs) : 0, limit: D.limit }); });
  },
};
