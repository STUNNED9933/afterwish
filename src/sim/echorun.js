// (2.68.0) The Echo Rift, made again. Ko Ko, 26 December 2026: "the echo rift i have forgotten, deserves a major reworked. I was thinking about removing it but actually the content looked
// decently fun. However it's entry does not belong in the waygate UI. I was thinking it could be a dungeon runner type game ... with suitable rewards".
//
// It was a map out in the world with twice its enemies and a six-minute clock. Now it is a run. A crack stands in Haven; past it a place that has already ended plays itself out once more,
// and comes apart behind you as it does. Four winding stretches, then whatever guards the end:
//
// - A stretch is one long way folded three times between walls. Its enemies wait lane by lane, and a lane's gate opens when its own have fallen.
// - The dark comes along the way behind you (`dark`, metres). It never waits. Inside it you lose health. That is the clock: nothing counts down on the screen but the ground.
// - Glints lie along the way, off the straight line. Every twelve and the whole party runs a little faster to the end of the run.
// - Floors that strike in time cross the middle lane: seen first, then walked between.
// - Two or three doors at the end of each stretch, each with a gift written over it (GIFTS). Going through one is choosing it.
// - The guardian, in a round hall where the dark has stopped. Then a grade, out of a hundred: how fast, how many glints, how many falls.
// - Six cards face down; the grade says how many you turn (CARDS). What was under the others is shown afterwards. Cards left when you go are turned for you.
//
// Its tiers, their levels and which are open are as they were (endgame.js riftLevel, riftTop; p.riftMax). It costs a Starglass Shard, and an S gives it back.
//
// It is a delve with `run` set (world.js, as the Spirit Realm is): one map at a time in a copy a party shares, which the server world knows already.
import { ENEMIES } from './defs.js';
import { MAPS, buildMap } from './maps.js';
import { dSin, dHypot } from './dmath.js';
import { makeRng } from './rng.js';
import { G_POOL, G_TUNE, gLowHp } from './gauntlet.js';
import { riftLevel, riftTop, RIFT_LEVELS } from './endgame.js';
import { SPIRIT_LV, SPIRIT_TOUGH, spiritFoes } from './spirit.js';
import { tierFor, makePiece, GEAR_SLOTS } from './gear.js';
import { oreId, oreTierOf } from './gearsources.js';
import { altFor, altPiece } from './altgear.js';

export const RUN = {
  stretches: 4, lives: 3,
  R: 41, lane: 16, half: 33, gap: 13, thick: 0.75, // the way: three lanes 16 m apart, 66 m long, a 13 m turn at each end
  grace: 7, over: [92, 86, 80, 74], // seconds before the dark sets out, and how long it takes to the end of each stretch
  bite: 0.06, beat: 0.5, // a share of health each half second in it
  glint: { every: 3.1, reach: 1.5, per: 12, ms: 0.03, most: 0.18 },
  packs: [5, 4, 5], more: 1, // enemies in each lane; one more a lane from the third stretch
  hp: 1.15, share: 0.017, boss: 0.42, crowd: 0.6, exp: 0.6, gold: 0.6, // (as spirit.js: of a field enemy's health; the least each has, of a Gauntlet floor's boss; the guardian's)
  bar: { warn: 1.0, every: 2.9, hurt: 0.14, w: 4.2 }, // a floor that strikes: shown so long, that often, for that share of health
  door: 1.7, hold: 0.35,
  // the grade: 55 for the clock (all of it at `fast` seconds, none at `slow`), 25 for glints, 20 for nobody falling
  fast: 215, slow: 420, marks: { clock: 55, glints: 25, falls: 20 },
  grades: [['S', 85], ['A', 68], ['B', 48], ['C', 0]],
  turns: { S: 3, A: 2, B: 2, C: 1 },
  minLevel: RIFT_LEVELS.from,
};
/** The gifts over the doors. `run`: for the rest of the run; `next`: for the stretch behind the door; `now`: at once. */
export const GIFTS = {
  might: { name: 'Might', line: '18% more damage to the end of the run', color: '#ff7a5a' },
  swift: { name: 'Swiftness', line: '10% faster, and skills come back 12% sooner', color: '#7fe6ff' },
  mend: { name: 'Mending', line: 'Full health, and one more life', color: '#7ff0a0' },
  still: { name: 'Stillness', line: 'The dark sets out 15 seconds later in the next stretch', color: '#c9b8ff' },
  memory: { name: 'Memory', line: 'Three times the EXP in the next stretch', color: '#ffd86a' },
  vein: { name: 'A Vein', line: 'Ore at the end of the next stretch', color: '#9fd0ff' },
  keepers: { name: 'Keepers', line: 'Two elites wait in every lane. One more card at the end', color: '#ff9adf' },
};
export const GIFT_IDS = Object.keys(GIFTS);
const POWER = ['might', 'swift', 'mend', 'still'], PAY = ['memory', 'vein', 'keepers'];
/** What can be under a card, by how good it is. n: how many, for a tier's level. */
export const CARDS = {
  plain: ['gold', 'exp', 'ore', 'sand'], good: ['prism', 'gear', 'alt', 'starfire'], great: ['wishglass', 'gild', 'ward', 'flame'],
};
export const PLACES = ['greenwood', 'fen', 'ridge', 'frost', 'dunes', 'hollow', 'spire', 'maw', 'keep', 'sanctum'];

/** A hero's record, cleaned: { v, runs, best: { tier: { g, m (marks), t (seconds) } }, cards: { left, turned } or null }. */
export function cleanRun(raw) {
  const out = { v: 1, runs: 0, best: {}, cards: null };
  if (!raw || typeof raw !== 'object') return out;
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
  out.runs = n(raw.runs, 0, 1e9);
  if (raw.best && typeof raw.best === 'object') for (const [k, b] of Object.entries(raw.best).slice(0, 400)) { const t = Number(k); if (Number.isInteger(t) && t > 0 && b && 'SABC'.includes(b.g) && b.g) out.best[t] = { g: b.g, m: n(b.m, 0, 100), t: n(b.t, 1, 36000) }; }
  const C = raw.cards;
  if (C && typeof C === 'object' && Array.isArray(C.all) && C.all.length === 6 && C.left > 0) out.cards = { tier: n(C.tier, 1, 999), left: n(C.left, 0, 6), all: C.all.map((c) => ({ k: String((c && c.k) || 'gold'), n: n(c && c.n, 1, 1e9), up: !!(c && c.up), ...(c && c.item && typeof c.item === 'object' ? { item: c.item } : {}) })) };
  return out;
}
/** How sturdy a run's enemies are at a level: the Spirit Realm's fitting for an ordinary hero of that level, between its depths; past the last tier a sixth more for each. */
export function runTough(tier) {
  const lv = riftLevel(tier), L = SPIRIT_LV; let i = 1;
  while (i < L.length - 1 && lv > L[i]) i++;
  const k = Math.max(0, Math.min(1, (lv - L[i - 1]) / (L[i] - L[i - 1])));
  let hp = SPIRIT_TOUGH[i - 1] + (SPIRIT_TOUGH[i] - SPIRIT_TOUGH[i - 1]) * k, dmg = 1;
  for (let n = RIFT_LEVELS.top; n < tier; n++) { hp *= 1.17; dmg *= 1.06; }
  return { hp, dmg };
}

// ---- the way
/** Metres along the way at a place (before it is turned about: see `flip`). Each lane is 66 m, each turn a lane's width. */
const LEN = RUN.half * 2, STEP = LEN + RUN.lane;
export const WAY = LEN * 3 + RUN.lane * 2;
export function wayAt(x, z, flip) {
  const X = x * flip.x, Z = z * flip.z, w = RUN.lane, h = RUN.half, c = (v) => Math.max(0, Math.min(LEN, v));
  const lane = Z < -w / 2 ? 0 : Z < w / 2 ? 1 : 2, turn = h - RUN.gap, near = (v) => Math.max(0, Math.min(1, (v - turn) / RUN.gap));
  // (round a turn the far wall is further along than the near one)
  if (lane === 0) return c(X + h) + Math.max(0, Z + w) * near(X);
  if (lane === 1) return STEP + c(h - X) + Math.min(0, Z) * near(X) + Math.max(0, Z) * near(-X);
  return STEP * 2 + c(X + h) - Math.max(0, w - Z) * near(-X);
}
/** The place `s` metres along it, `side` metres off its middle. */
export function wayPoint(s, side, flip) {
  const w = RUN.lane, h = RUN.half; let x, z, q = Math.max(0, Math.min(WAY, s));
  if (q <= LEN) { x = -h + q; z = -w + side; } else if (q <= STEP) { x = h - side * 0.4; z = -w + (q - LEN); } else if (q <= STEP + LEN) { x = h - (q - STEP); z = side; } else if (q <= STEP * 2) { x = -h + side * 0.4; z = q - STEP - LEN; } else { x = -h + (q - STEP * 2); z = w + side; }
  const r = dHypot(x, z), m = RUN.R - 2.5;
  if (r > m) { x *= m / r; z *= m / r; }
  return { x: x * flip.x, z: z * flip.z };
}
export const flipOf = (seed) => ({ x: seed & 1 ? -1 : 1, z: seed & 2 ? -1 : 1 });
/** Where a stretch's glints lie: a line that weaves from wall to wall. */
export function glintsOf(seed) {
  const flip = flipOf(seed), out = [], a = (seed % 628) / 100;
  for (let s = 9; s < WAY - 6; s += RUN.glint.every) out.push(wayPoint(s, dSin(s * 0.21 + a) * 5.2, flip));
  return out;
}
/** The doors at a stretch's end: at the far side of the last lane. */
export function doorSpots(n, flip) { const w = RUN.lane; return Array.from({ length: n }, (_, i) => ({ x: (RUN.half - 7.5 + (n > 2 && i === 1 ? 1.5 : 0)) * flip.x, z: (w + (i - (n - 1) / 2) * 5.4) * flip.z })); }
/** The floors that strike in the middle lane (one more place from the third stretch): { x, z, len, off }. */
export function barsOf(room, seed) {
  const n = 3 + room, out = [], from = STEP + 13, to = STEP + LEN - 13, flip = flipOf(seed);
  for (let i = 0; i < n; i++) { const p = wayPoint(from + ((to - from) * i) / (n - 1), 0, flip); out.push({ x: p.x, z: 0, off: (i % 2) * (RUN.bar.every / 2) }); }
  return out;
}
/** A stretch, or the guardian's hall, built from its seed (the same for everyone in the run). */
export function buildRunRoom(D) {
  const place = MAPS[D.place] || MAPS.greenwood, last = D.room >= RUN.stretches, seed = D.seed + D.room;
  const def = { name: 'Echo Rift', theme: place.theme, radius: last ? 23 : RUN.R, level: D.lvl, levelSpan: 0, song: 'starwell', roster: {}, spawns: 0, trees: 0, rocks: 0, houses: 0, boss: null, portals: [{ to: 'town', angle: Math.PI }] };
  const map = buildMap('delve', { def, key: `run:${D.place}:${seed}` });
  map.id = 'delve'; map.room = D.room; map.run = { seed, last, place: D.place };
  if (last) return map;
  const flip = flipOf(seed), w = RUN.lane / 2, turn = RUN.half - RUN.gap;
  map.run.flip = flip;
  map.portals = []; // (no way back but giving up: the dark is there)
  const wall = (x0, x1, z, hd, more) => ({ kind: 'riftwall', shape: 'box', x: ((x0 + x1) / 2) * flip.x, z: z * flip.z, hw: (x1 - x0) / 2, hd, rot: 0, r: dHypot((x1 - x0) / 2, hd), ...more });
  map.obstacles = map.obstacles.filter((o) => o.kind !== 'sign' && o.kind !== 'npc').concat([
    wall(-RUN.R, turn, -w, RUN.thick), wall(-turn, RUN.R, w, RUN.thick),
    wall(turn, RUN.R, -w, 0.6, { kind: 'riftgate', id: 'gate0' }), wall(-RUN.R, -turn, w, 0.6, { kind: 'riftgate', id: 'gate1' }),
  ]);
  // what the walls are made of: the place's own rocks, close together (the renderer draws them as it draws any)
  const rng = makeRng(seed * 7 + 3);
  for (const [x0, x1, z] of [[-RUN.R + 1.5, turn - 0.4, -w], [-turn + 0.4, RUN.R - 1.5, w]]) for (let x = x0; x < x1; x += 1.45 + rng() * 0.35) map.obstacles.push({ kind: 'rock', shape: 'circle', soft: true, x: x * flip.x, z: (z + (rng() - 0.5) * 0.5) * flip.z, r: 1, scale: 0.85 + rng() * 0.45, turn: rng() * 6 });
  return map;
}
/** Marks out of a hundred, and the grade. */
export function runMarks(secs, glints, of, falls) {
  const M = RUN.marks, clock = Math.round(M.clock * Math.max(0, Math.min(1, (RUN.slow - secs) / (RUN.slow - RUN.fast)))), g = Math.round(M.glints * Math.min(1, glints / Math.max(1, of * 0.9))), f = Math.max(0, M.falls - falls * 10);
  const all = clock + g + f;
  return { clock, glints: g, falls: f, all, grade: RUN.grades.find(([, at]) => all >= at)[0] };
}

export const runMethods = {
  runRec(p = this.player) { return p.run || (p.run = cleanRun(null)); },
  /** Why the crack will not let you in now (null when it will). */
  runWhy(p = this.player) {
    if (this.mode !== 'explore' || this.trial || !this.map || !this.map.safe || this.delve) return 'The crack is in Haven.';
    if (!(p.bossKills && p.bossKills.boss > 0)) return 'It opens once you have beaten The Warden.';
    if (p.level < RUN.minLevel) return `It opens at level ${RUN.minLevel}.`;
    if (this.cur !== this.heroes[0] && !this.travelHook) return 'The party leader goes in first.';
    if ((p.tickets || 0) < 1) return 'It takes a Starglass Shard. Elites and bosses carry them.';
    return null;
  },
  enterRun(tier) {
    const p = this.player;
    const why = this.runWhy(p);
    if (why) { this.emit('runNo', { why, hero: this.cur.pid }); return false; }
    this.runSettle(p); // (cards from the last one, never turned)
    const t = Math.max(1, Math.min(riftTop(p), Math.floor(Number(tier) || 1))), seed = Math.floor(this.rng() * 1e9);
    p.tickets--;
    const lvl = riftLevel(t);
    this.goMap('delve', 'town', { delve: { run: true, tier: t, rooms: RUN.stretches + 1, room: 0, route: [0, 1, 2, 3, 4], seed, state: 'fight', wait: 0, clock: 0, lvl, from: 'town', place: PLACES[seed % PLACES.length], boss: G_POOL[Math.floor(seed / 7) % G_POOL.length], gifts: {}, glints: 0, of: 0, falls: 0 } });
    return true;
  },
  /** The stretch the run is in, or the guardian's hall, set out. */
  runSpawn() {
    const D = this.delve, last = D.room >= RUN.stretches, seed = D.seed + D.room;
    if (D.room === 0) for (const h of this.heroes) if (h.player) { h.player.livesMap = 'delve'; h.player.bossLives = RUN.lives; h.player.bossRevive = false; }
    D.t = 0; D.lane = 0; D.dark = -99; D.doors = null; D.state = 'fight'; D.biteT = 0;
    if (!(D.boss0 > 0)) {
      const low = gLowHp(D.boss, D.lvl);
      if (low != null) D.boss0 = low;
      else { const e = this.spawnEnemy(D.boss, { x: 0, z: 0, level: D.lvl }); D.boss0 = e ? Math.round(e.maxHp * (G_TUNE[D.boss] || [1])[0]) : 1; if (e) { this.enemies = this.enemies.filter((x) => x !== e); this.events = this.events.filter((ev) => ev.id !== e.id); } }
    }
    this.recalcAll();
    if (last) { this.runPlace(0, 9.5); this.runGuardian(); return; }
    const flip = flipOf(seed);
    D.got = '0'.repeat(glintsOf(seed).length); D.of += D.got.length;
    this.runPlace(...Object.values(wayPoint(2, 0, flip)), flip.x > 0 ? 0 : Math.PI);
    this.runLane(0);
    this.emit('runRoom', { n: D.room + 1, of: RUN.stretches + 1, tier: D.tier, place: (MAPS[D.place] || {}).name || '', gift: D.gift || null });
  },
  recalcAll() { const was = this.cur; for (const h of this.heroes) if (h.player && h.player.stats) { this.use(h); this.recalcStats(); } this.use(was); },
  /** Everyone at the way in, a step apart. */
  runPlace(x, z, facing = 0) {
    this.heroes.forEach((h, i) => { const p = h.player; if (!p) return; const c = this.clampToArena(x, z + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4 : 0), 1); p.x = p.px = c.x; p.z = p.pz = c.z; p.facing = facing; p.moveTarget = null; p.targetId = null; p.dash = null; p.leap = null; });
  },
  runDress(e, base) {
    const D = this.delve, T = runTough(D.tier);
    e.maxHp = e.hp = Math.max(1, Math.round(base * T.hp)); e.dmgMult = (e.dmgMult || 1) * RUN.crowd * T.dmg;
    const more = D.gift === 'memory' ? 3 : 1;
    e.expValue = (e.expValue || 0) * RUN.exp * more; e.goldValue = Math.round((e.goldValue || 0) * RUN.gold);
    e.home = null; e.aggro = true; e.running = true;
  },
  /** A lane's own, waiting in it. */
  runLane(k) {
    const D = this.delve, seed = D.seed + D.room, flip = flipOf(seed), rng = makeRng(seed * 13 + k * 7 + 5), foes = spiritFoes(D.lvl);
    D.lane = k;
    const n = RUN.packs[k] + (D.room >= 2 ? RUN.more : 0), elites = (D.gift === 'keepers' ? 2 : 0) + (k === 2 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const c = wayPoint(STEP * k + 24 + ((LEN - 34) * i) / Math.max(1, n - 1) + rng() * 3, (rng() - 0.5) * 8, flip);
      const e = this.spawnEnemy(foes.types[Math.floor(rng() * foes.types.length)], { x: c.x, z: c.z, level: D.lvl });
      if (!e) continue;
      e.x = e.px = c.x; e.z = e.pz = c.z;
      D.exp1 = Math.max(D.exp1 || 0, e.expValue || 0);
      this.runDress(e, Math.max(e.maxHp * RUN.hp, D.boss0 * RUN.share));
      if (i < elites) this.makeElite(e, D.tier >= 20 ? 2 : 1);
    }
  },
  runGuardian() {
    const D = this.delve, e = this.spawnEnemy(D.boss, { x: 0, z: -7, level: D.lvl });
    if (e) {
      e.x = e.px = 0; e.z = e.pz = -7;
      this.runDress(e, D.boss0 * RUN.boss);
      e.dmgMult *= (G_TUNE[D.boss] || [1, 1])[1] / RUN.crowd;
      e.home = { x: 0, z: -7 };
      e.realmBoss = true; e.noLoot = true; e.exp = e.expValue = e.goldValue = 0; // (its fall is the run's end and nothing else: spirit.js says why)
    }
    this.emit('runRoom', { n: D.room + 1, of: RUN.stretches + 1, tier: D.tier, boss: ENEMIES[D.boss] ? ENEMIES[D.boss].name : '', gift: D.gift || null });
  },
  runStep(dt) {
    const D = this.delve;
    if (D.state === 'done') return;
    D.clock += dt; D.t += dt;
    const left = this.enemies.some((e) => e.running && !e.dead);
    if (D.room >= RUN.stretches) { if (!left) this.runEnd(); return; }
    const seed = D.seed + D.room, flip = flipOf(seed), alive = this.heroes.filter((h) => h.player && !h.player.dead);
    // the dark
    const grace = RUN.grace + (D.gift === 'still' ? 15 : 0), was = D.dark;
    D.dark = D.t < grace ? -99 : ((D.t - grace) / RUN.over[D.room]) * WAY;
    if (was < 0 && D.dark >= 0) this.emit('runDark', { x: wayPoint(0, 0, flip).x, z: wayPoint(0, 0, flip).z });
    if ((D.biteT -= dt) <= 0) {
      D.biteT = RUN.beat;
      for (const h of alive) if (wayAt(h.player.x, h.player.z, flip) < D.dark - 0.6) this.as(h, (p) => {
        if (p.arriveT > 0) return;
        this.mechBlow = 'the dark behind you'; try { this.takeDamage(Math.round(p.stats.maxHp * RUN.bite), null, true); } finally { this.mechBlow = null; }
        this.emit('runBite', { hero: h.pid, x: p.x, z: p.z });
      });
    }
    // glints
    const G = this._runG && this._runG.seed === seed ? this._runG.at : (this._runG = { seed, at: glintsOf(seed) }).at;
    let got = null;
    for (const h of alive) { const p = h.player; for (let i = 0; i < G.length; i++) if (D.got[i] === '0' && Math.abs(G[i].x - p.x) < RUN.glint.reach && Math.abs(G[i].z - p.z) < RUN.glint.reach && (!got || !got.includes(i))) (got || (got = [])).push(i); }
    if (got) {
      const s = D.got.split(''), n0 = Math.floor(D.glints / RUN.glint.per); for (const i of got) s[i] = '1'; D.got = s.join(''); D.glints += got.length;
      const up = Math.floor(D.glints / RUN.glint.per) > n0;
      if (up) this.recalcAll();
      this.emit('runGlint', { x: G[got[0]].x, z: G[got[0]].z, n: D.glints, up });
    }
    // the floors that strike, while the middle lane is open
    if (D.lane === 1 || (D.lane === 2 && D.t - (D.laneT || 0) < 6)) this.runBars(D, seed, alive);
    // a lane cleared
    if (D.state === 'fight' && !left) {
      if (D.lane < 2) {
        const id = 'gate' + D.lane;
        this.obstacles = this.map.obstacles = this.obstacles.filter((o) => o.id !== id);
        this.nav = null; D.laneT = D.t;
        this.emit('runGate', { k: D.lane });
        this.runLane(D.lane + 1);
      } else {
        D.state = 'doors'; D.doors = this.runDoors(); D.holdT = 0;
        if (D.gift === 'vein') for (const h of this.heroes) this.as(h, () => { const n = 10 + Math.floor(D.tier / 2); this.giveOre(oreId(oreTierOf(D.lvl)), n); this.emit('runPaid', { hero: h.pid, k: 'ore', n }); });
        this.emit('runDoors', { doors: D.doors });
      }
    }
    if (D.state === 'doors') {
      const at = doorSpots(D.doors.length, flip); let on = -1;
      for (const h of alive) { const i = at.findIndex((d) => dHypot(d.x - h.player.x, d.z - h.player.z) < RUN.door); if (i >= 0) { on = i; break; } }
      D.holdT = on >= 0 && on === D.on ? D.holdT + dt : 0; D.on = on;
      if (on >= 0 && D.holdT >= RUN.hold) this.runThrough(D.doors[on]);
    }
  },
  runBars(D, seed, alive) {
    const B = RUN.bar, bars = this._runB && this._runB.seed === seed ? this._runB.at : (this._runB = { seed, at: barsOf(D.room, seed), on: {} }).at, on = this._runB.on;
    bars.forEach((b, i) => {
      const k = D.t + b.off, n = Math.floor(k / B.every), t = k - n * B.every;
      if (t < B.warn) {
        if (!on[i]) { on[i] = { id: this.nextId++, owner: null, kind: 'rect', x: b.x, z: -RUN.lane / 2 + 0.7, dir: Math.PI / 2, length: RUN.lane - 1.4, width: B.w, t: 0, dur: B.warn, parryable: false, cue: false }; this.telegraphs.push(on[i]); }
        on[i].t = t;
      } else if (on[i]) {
        const T = on[i]; on[i] = null; this.telegraphs = this.telegraphs.filter((x) => x !== T);
        this.emit('runBar', { x: b.x, z: 0, w: B.w, len: RUN.lane - 1.4 });
        for (const h of alive) if (Math.abs(h.player.x - b.x) < B.w / 2 + 0.15 && Math.abs(h.player.z) < RUN.lane / 2) this.as(h, () => this.hitPlayer(0, { doom: B.hurt }));
      }
    });
  },
  /** The gifts over the doors: one that helps, one that pays, and (from the second stretch) a third of either. */
  runDoors() {
    const D = this.delve, rng = makeRng(D.seed * 3 + D.room * 101 + 9), last = D.room === RUN.stretches - 1;
    const power = POWER.filter((g) => !(last && g === 'still') && !(g === 'might' && (D.gifts.might || 0) >= 3)), pay = last ? ['keepers'] : PAY.slice(), take = (L) => L.splice(Math.floor(rng() * L.length), 1)[0];
    const out = [take(power), last ? take(power) : take(pay)];
    if (D.room > 0) out.push(take(rng() < 0.5 && pay.length && !last ? pay : power));
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  },
  runThrough(g) {
    const D = this.delve;
    D.gifts[g] = (D.gifts[g] || 0) + 1; D.gift = g;
    if (g === 'mend') for (const h of this.heroes) { const p = h.player; if (!p) continue; p.bossLives = (p.bossLives || 0) + 1; if (!p.dead) p.hp = p.stats.maxHp; }
    this.emit('runGift', { g, n: D.gifts[g] });
    D.room++;
    this.telegraphs = [];
    this.loadMap('delve', 'delve');
    this.runSpawn();
  },
  /** What the gifts and glints do to a hero (recalcStats). */
  runMods(m) {
    const D = this.delve, G = D.gifts || {};
    m.adPct += 0.18 * (G.might || 0); m.msPct += 0.1 * (G.swift || 0) + Math.min(RUN.glint.most, RUN.glint.ms * Math.floor((D.glints || 0) / RUN.glint.per)); m.haste += 14 * (G.swift || 0);
  },
  /** Up again: as far along as the dark allows, with a little ground to spare. */
  runRise(p) {
    const D = this.delve; D.falls++;
    if (D.room >= RUN.stretches) { p.x = p.px = 0; p.z = p.pz = 9.5; return; }
    const flip = flipOf(D.seed + D.room), s = Math.min(STEP * D.lane + LEN - 4, Math.max(STEP * D.lane + 3, D.dark + 16)), c = wayPoint(s, 0, flip);
    p.x = p.px = c.x; p.z = p.pz = c.z;
  },
  runEnd() {
    const D = this.delve, secs = Math.round(D.clock * 10) / 10, M = runMarks(secs, D.glints, D.of, D.falls);
    D.state = 'done'; D.marks = M;
    for (const h of this.heroes) this.as(h, (p) => {
      const rec = this.runRec(p), best = rec.best[D.tier], opened = D.tier + 1 > (p.riftMax || 1) ? D.tier + 1 : 0, first = !best;
      rec.runs++;
      if (!best || M.all > best.m || (M.all === best.m && secs < best.t)) rec.best[D.tier] = { g: M.grade, m: M.all, t: Math.round(secs) };
      p.riftMax = Math.max(p.riftMax || 1, D.tier + 1);
      if (D.tier >= 10) this.unlockGlow('rift');
      if (M.grade === 'S') p.tickets += 1;
      this.bountyEvent('rift');
      this.safeArrive(p);
      rec.cards = { tier: D.tier, left: Math.min(5, RUN.turns[M.grade] + (D.gifts.keepers || 0)), all: this.runCards(p, first) };
      this.questEvent('echorun', { tier: D.tier });
      this.emit('runEnd', { won: true, hero: h.pid, tier: D.tier, secs, marks: M, glints: D.glints, of: D.of, falls: D.falls, opened, first, best: rec.best[D.tier].m === M.all, cls: this.cls, spec: p.spec, heroes: this.heroes.length });
    });
  },
  /** Six cards for a hero: three plain, two good, one great, in no order anyone could know. */
  runCards(p, first) {
    const D = this.delve, rng = this.streamRng('runcards', D.seed % 1e6 + this.cur.pid * 31), lv = D.lvl, of = (L) => L[Math.floor(rng() * L.length)];
    const plain = CARDS.plain.slice(), good = CARDS.good.slice(), take = (L) => L.splice(Math.floor(rng() * L.length), 1)[0];
    const make = (k) => {
      const k2 = 1 + D.tier / 12, t = tierFor(Math.max(10, Math.min(180, lv)));
      if (k === 'gold') return { k, n: Math.round((400 + 60 * lv) * (0.8 + rng() * 0.6)) };
      if (k === 'exp') return { k, n: Math.max(50, Math.round((D.exp1 || 10) * 26)) };
      if (k === 'ore') return { k, n: Math.round(8 + 6 * k2) };
      if (k === 'sand') return { k, n: Math.round(3 + 3 * k2) };
      if (k === 'prism') return { k, n: rng() < 0.35 ? 2 : 1 };
      if (k === 'starfire') return { k, n: 1 };
      if (k === 'gear' || k === 'flame') return { k, n: 1, item: makePiece(rng, { slot: of(GEAR_SLOTS), tier: Math.min(t, tierFor(Math.max(10, Math.min(180, p.level)))), cls: this.cls, boss: true, how: k === 'flame' ? 'starfire' : 'drop' }) };
      if (k === 'alt') return { k, n: 1, item: altPiece(rng, altFor(rng, this.cls, p.fellows), lv, { boss: true }) };
      if (k === 'wishglass') return { k, n: 1 };
      return { k, n: 1 }; // gild (a Gilded Prism), ward (an Anvil Ward)
    };
    const all = [take(plain), take(plain), take(plain), take(good), take(good), first ? 'ward' : of(lv >= 100 ? CARDS.great : ['wishglass', 'ward', 'flame'])].map(make);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return all.map((c) => ({ ...c, up: false }));
  },
  /** Home: from a run that is over, or giving one up. Each hero goes alone on the server world; in a room the host takes everyone. */
  runHome() {
    if (!this.delve || !this.delve.run || !this.map || this.map.id !== 'delve') return;
    if (!this.travelHook && this.heroes.length > 1 && this.cur !== this.heroes[0]) return;
    this.runSettle();
    if (this.travelHook) this.goMap('town', 'delve'); else this.loadMap('town', 'delve');
  },
  /** Turn a card. */
  runTurn(i) {
    const p = this.player, C = p.run && p.run.cards, c = C && C.all[Math.floor(Number(i))];
    if (!c || c.up || !(C.left > 0) || this.trial) return false;
    c.up = true; C.left--;
    this.runGive(p, c, C.tier);
    this.emit('runCard', { hero: this.cur.pid, i: Math.floor(Number(i)), k: c.k, n: c.n, name: c.item ? c.item.name : '', left: C.left });
    if (!C.left) { p.run.shown = C.all; p.run.cards = null; }
    return true;
  },
  runGive(p, c, tier) {
    const lv = riftLevel(tier);
    if (c.k === 'gold') p.gold += c.n;
    else if (c.k === 'exp') this.gainExp(c.n);
    else if (c.k === 'ore') this.giveOre(oreId(oreTierOf(lv)), c.n);
    else if (c.k === 'prism') this.giveCube('prism', c.n, true);
    else if (c.k === 'wishglass') this.giveCube('wishglass', c.n, true);
    else if (c.k === 'gild') this.giveCube('starlit', c.n, true);
    else if (c.k === 'alt') { this.altKeep(c.item); }
    else if (c.item) this.giveItem(c.item);
    else this.giveMisc(c.k, c.n); // sand, starfire, ward
  },
  /** Cards left when a hero goes, or starts another run: turned for them. */
  runSettle(p = this.player) {
    const C = p.run && p.run.cards;
    if (!C || !(C.left > 0)) return;
    const got = [];
    for (let i = 0; i < 6 && C.left > 0; i++) if (!C.all[i].up) { C.all[i].up = true; C.left--; this.runGive(p, C.all[i], C.tier); got.push({ k: C.all[i].k, n: C.all[i].n, name: C.all[i].item ? C.all[i].item.name : '' }); }
    p.run.cards = null;
    this.emit('runSettled', { hero: this.cur.pid, got });
  },
};
/** What a friend's screen needs of a run (net/sync.js). */
const r1 = (v) => Math.round(v * 10) / 10;
export const runSnap = (D) => ({ run: true, from: D.from, lvl: D.lvl, place: D.place, clock: r1(D.clock), t: r1(D.t || 0), dark: r1(D.dark), lane: D.lane, got: D.got, glints: D.glints, of: D.of, falls: D.falls, gifts: D.gifts, gift: D.gift, doors: D.doors, marks: D.marks });
/** ...and of a hero's record: what is under a card is told once it is turned (or once none are left to turn). */
export const runShown = (r) => (r && r.cards ? { ...r, cards: { ...r.cards, all: r.cards.all.map((c) => (c.up ? c : { up: false })) } } : r);
/** Open, on a friend's screen, the gates that have opened (each lane reached has its own open behind it). */
export function runGates(world) {
  const D = world.delve, shut = (o) => o.kind !== 'riftgate' || Number(o.id.slice(4)) >= D.lane;
  if (world.obstacles.every(shut)) return;
  world.obstacles = world.map.obstacles = world.obstacles.filter(shut); world.nav = null;
}
