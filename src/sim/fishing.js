// (1.66) Fishing. Ko Ko, 9 December 2026: "I also want to add fishing in the game with worth while rewards."
//
// What it is: pools on the road maps and in the two homes. Stand by one and cast (the interact key or a right-click);
// wait for the bite; then hook it. A ring closes on the float while it bites: hooked early it is a catch, hooked in
// the last third of a second it is a perfect catch (better fish), left too long it is gone. No rod to buy, no bait,
// no daily limit (P9): a few minutes by a pool is a complete thing to do.
//
// What it pays (worth the while, and never a better way to gear than fighting):
//   - every fish: gold, by its rarity and the hero's level;
//   - Rare and better: Ember Plums (what a wyrm eats: sim/wyrms.js), so every class can feed the account's wyrms;
//   - now and then a waterlogged chest instead of a fish; the two rarest fish bring a chest of their own;
//   - the journal: each kind caught for the first time gives Wish Tokens and a sliver of a stat for good (the same
//     table as an owned cosmetic, sim/shop.js OWN_STATS), and every kind keeps its record length.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { OWN_STATS } from './shop.js';

export const FISH_RARITY = ['Common', 'Rare', 'Epic', 'Mythic', 'Immortal'];
export const FISH_COLOR = ['#c9c2ae', '#5aa8ff', '#b07aff', '#ff8a3a', '#ff4a5c'];
export const FISH = {
  combatGap: 2, // (1.74.29) seconds after the last blow, either way, before a line can be cast
  reach: 5.2, // how far from a lake's edge a cast can be made (2.68.0: from anywhere in the brush on its bank; it was 3.5, and the prompt's 3.2, so a step off its middle there was nothing to press)
  wait: [2.4, 5.6], // seconds until the bite
  // (1.70) Ko Ko: "there needs to be variety when it is time to catch the fish, instead of always having a sweet spot
  // at the end ... (could have multiple quick time events)". A catch is one to three pulls: the bite, and for a fish
  // of some weight one or two more as it fights. Each pull is a marker crossing a bar with a sweet spot somewhere on
  // it (never the same place), moving one of three ways: straight across, there and back, or slow then fast.
  // windows/zones: seconds a pull lasts, and how wide its sweet spot is, by pull. pulls: how many, by rarity.
  windows: [1.5, 1.25, 1.05], zones: [0.3, 0.24, 0.2], pulls: [1, 2, 2, 3, 3],
  // (1.71.3) Ko Ko: "fishing should have multiple zoned for different results: bad, good, perfect ... and announce results
  // after the player clicks". Each pull's band (zones) is Good; the middle `perfect` of it is Perfect; off it is Bad.
  // The bite: any press hooks, a better grade a better fish (gradeBy). A fight: a Bad press lets the line slacken, and
  // the second slack throws the hook (`slack`). The catch is Perfect only if every press was.
  perfect: 0.34, gradeBy: { bad: 1, good: 1.2, perfect: 1.6 }, slack: 2,
  // one cast in a hundred, by what comes up (a perfect hook: everything but a Common is `perfectBy` times likelier)
  odds: { common: 60, rare: 25, epic: 9.6, chest: 4, mythic: 1.2, immortal: 0.2 }, perfectBy: 1.6,
  gold: [0.5, 1.5, 4, 12, 40], // times (12 + 3 a level)
  plums: [0, 1, 2, 5, 12], tokens: [1, 2, 4, 10, 25], // Ember Plums a fish; Wish Tokens for a kind's first catch
  chestGilded: 0.25, // a waterlogged chest is Gilded this often (else wooden)
  pools: 2, poolR: 4.0, // (1.70) lakes, not ponds
  homeR: 9, homeLake: { x: 47, z: 0 }, // (its ground is kept clear in sim/maps.js) // (1.71) Ko Ko: "i want the wishkeep's fishing lake to be bigger, with an actual bridge"
};
/** Which water a map's pools hold. */
export const FISH_WATER = { greenwood: 'meadow', wishkeep: 'meadow', fen: 'marsh', hollow: 'marsh', ridge: 'ash', keep: 'ash', maw: 'ash', frost: 'cold', spire: 'cold', dunes: 'sand', sanctum: 'star', wilds: 'star', asterfell: 'star' };
export const WATER_NAME = { meadow: 'Meadow water', marsh: 'Marsh water', ash: 'Ash water', cold: 'Cold water', sand: 'Sand springs', star: 'Star water' };

const f = (id, name, water, rarity, stat, cm, text, map = null) => ({ id, name, water, rarity, stat, cm, text, map });
/** Every kind of fish: where it lives (`water`; null: any pool), its rarity, the stat its first catch gives, its length in cm. */
export const FISHES = [
  f('mossback', 'Mossback Minnow', 'meadow', 0, 'hp', [6, 14], 'Green as the bank it hides under.'),
  f('brookdart', 'Brook Dart', 'meadow', 0, 'as', [9, 20], 'Gone before the ripple.'),
  f('lanternfin', 'Lanternfin', 'meadow', 1, 'crit', [18, 36], 'Its fins hold the last of the evening.'),
  f('greenwhisker', 'Old Greenwhisker', 'meadow', 2, 'ad', [48, 92], 'Every village has a story about the one that got away. This is it.'),
  f('mudskip', 'Fen Skipper', 'marsh', 0, 'haste', [7, 16], 'Walks when it is bored of swimming.'),
  f('reedeel', 'Reed Eel', 'marsh', 0, 'hp', [30, 70], 'Mostly neck.'),
  f('sporegill', 'Sporegill', 'marsh', 1, 'ad', [16, 34], 'Glows faintly, and should not be licked.'),
  f('gloomcarp', 'Gloom Carp', 'marsh', 2, 'critDmg', [40, 84], 'It has never seen the sun and holds it against you.'),
  f('cinderling', 'Cinderling', 'ash', 0, 'as', [8, 18], 'Warm to the hand.'),
  f('sootscale', 'Sootscale', 'ash', 0, 'haste', [12, 26], 'Leaves your fingers black.'),
  f('embertail', 'Embertail', 'ash', 1, 'ad', [20, 40], 'The tail is still lit.'),
  f('obsidianpike', 'Obsidian Pike', 'ash', 2, 'crit', [60, 120], 'A blade that happens to swim.'),
  f('rimeling', 'Rimeling', 'cold', 0, 'hp', [7, 15], 'Clear as the ice over it.'),
  f('snowperch', 'Snow Perch', 'cold', 0, 'haste', [14, 30], 'Fat for the winter. It is always winter.'),
  f('frostfin', 'Frostfin', 'cold', 1, 'crit', [22, 44], 'Its scales ring when they touch.'),
  f('glaciergar', 'Glacier Gar', 'cold', 2, 'ad', [70, 140], 'Older than the pass.'),
  f('sandloach', 'Sand Loach', 'sand', 0, 'as', [8, 18], 'Sleeps under the spring through the dry months.'),
  f('sunscale', 'Sunscale', 'sand', 0, 'hp', [12, 24], 'Bright enough to find by.'),
  f('miragefish', 'Miragefish', 'sand', 1, 'ad', [18, 38], 'There were two a moment ago.'),
  f('dunesturgeon', 'Dune Sturgeon', 'sand', 2, 'critDmg', [80, 160], 'It swam here when this was a sea.'),
  f('glimmer', 'Glimmerling', 'star', 0, 'haste', [5, 12], 'A spark that learned to swim.'),
  f('nightminnow', 'Night Minnow', 'star', 0, 'as', [8, 18], 'Dark, with one white point on each flank.'),
  f('cometail', 'Cometail', 'star', 1, 'crit', [24, 48], 'Always leaving.'),
  f('starlitkoi', 'Starlit Koi', 'star', 2, 'ad', [50, 100], 'Someone wished on it once. It has not decided yet.'),
  // (1.70) one that lives on a single map only: "add fishing lakes through different maps, with different fishes to catch"
  f('dapplefin', 'Dapplefin', 'meadow', 1, 'hp', [20, 42], 'Spotted like the light under the trees of the Trail.', 'greenwood'),
  f('spitgudgeon', 'Spitting Gudgeon', 'marsh', 1, 'as', [14, 30], 'It learned it from the neighbours.', 'fen'),
  f('ashjack', 'Ashjack', 'ash', 1, 'crit', [26, 54], 'Grey as the Ridge, and as hard to hold.', 'ridge'),
  f('wardenbream', "Warden's Bream", 'ash', 1, 'hp', [30, 60], 'Fed from the Keep kitchens for a hundred years.', 'keep'),
  f('passchar', 'Pass Char', 'cold', 1, 'ad', [28, 56], 'It runs the meltwater every spring that never comes.', 'frost'),
  f('scarback', 'Scarback', 'sand', 1, 'critDmg', [24, 50], 'Every scar is a heron it outlived.', 'dunes'),
  f('capguppy', 'Gloomcap Guppy', 'marsh', 1, 'haste', [8, 18], 'Wears a small mushroom. Nobody knows why.', 'hollow'),
  f('stormfin', 'Stormfin', 'cold', 1, 'as', [22, 46], 'It rises when the thunder does.', 'spire'),
  f('magmagill', 'Magmagill', 'ash', 1, 'ad', [20, 44], 'Breathes water you could boil an egg in.', 'maw'),
  f('haloray', 'Halo Ray', 'star', 1, 'crit', [40, 80], 'A ring of light swims a little ahead of it.', 'sanctum'),
  f('shardfin', 'Shardfin', 'star', 1, 'critDmg', [18, 40], 'Its fins are the same glass as the Wilds.', 'wilds'),
  f('asterperch', 'Aster Perch', 'star', 1, 'hp', [22, 44], 'Five points on its back, like the flower.', 'asterfell'),
  f('wishfin', 'Wishfin', null, 3, 'ad', [60, 130], 'It comes up in any water, and never where you look for it.'),
  f('starcarp', 'The Old Star-Carp', null, 4, 'critDmg', [120, 260], 'One fish, they say, in every pool at once.'),
];
export const FISH_BY_ID = Object.fromEntries(FISHES.map((x) => [x.id, x]));
/** What a kind's first catch gives for good. */
export const fishStat = (F) => ({ [F.stat]: OWN_STATS[F.stat][Math.min(3, F.rarity)] });
/** The power of a hero's journal: every kind they have caught. */
export function journalPower(fish) {
  const out = { ad: 0, crit: 0, critDmg: 0, hp: 0, as: 0, haste: 0, n: 0 };
  for (const id in (fish && fish.caught) || {}) { const F = FISH_BY_ID[id]; if (!F) continue; out[F.stat] += OWN_STATS[F.stat][Math.min(3, F.rarity)]; out.n++; }
  for (const k of ['ad', 'hp', 'as', 'critDmg']) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
}
/** A hero's journal, checked: { caught: { id: [times, best cm] }, casts } */
export function cleanFish(s) {
  const caught = {};
  for (const id in (s && s.caught) || {}) { const F = FISH_BY_ID[id], v = s.caught[id]; if (F && Array.isArray(v)) caught[id] = [Math.max(1, Math.floor(Number(v[0]) || 1)), Math.max(F.cm[0], Math.min(F.cm[1], Math.floor(Number(v[1]) || F.cm[0])))]; }
  return { caught, casts: Math.max(0, Math.floor(Number(s && s.casts) || 0)) };
}
/**
 * A map's pools: the same on every machine (no randomness but the map's own name). Clear of everything solid, of
 * the ways in and out, and of each other.
 * @returns {{ x, z, r, water }[]}
 */
export function poolsOf(map, radius) {
  const water = map && FISH_WATER[map.id];
  if (!water) return [];
  if (map.fishPools) return map.fishPools; // (2.68.0) worked out as the map was built (bankBrush clears trees for its brush, which would move them)
  let h = 2166136261;
  for (const ch of 'pool:' + map.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  const keep = [], R = radius || map.radius || 40, r = map.id === 'wishkeep' ? FISH.homeR : FISH.poolR;
  for (const g of map.portals || []) keep.push({ x: g.x, z: g.z, r: (g.r || 2) + 4 });
  for (const g of map.waystones || []) keep.push({ x: g.x, z: g.z, r: (g.r || 1.5) + 3 });
  if (map.waygate) keep.push({ x: map.waygate.x, z: map.waygate.z, r: (map.waygate.r || 3) + 4 });
  for (const o of map.obstacles || []) keep.push({ x: o.x, z: o.z, r: (o.r || Math.max(o.w || 0, o.h || 0, o.d || 0) / 2 || 1) + (o.kind === 'npc' ? 2.5 : 1.2) });
  if (r > FISH.poolR) keep.push({ x: 0, z: 0, r: 10 }); // (1.71) the big lake keeps off the keep's plaza
  if (map.id === 'wishkeep') return [{ x: FISH.homeLake.x, z: FISH.homeLake.z, r, water }]; // (1.71) one big lake, always in the same place
  const out = [], want = map.safe ? 1 : FISH.pools;
  const fits = (x, z) => !keep.some((k) => dHypot(k.x - x, k.z - z) < k.r + r * (r > FISH.poolR ? 1.1 : 1.35)) && !out.some((k) => dHypot(k.x - x, k.z - z) < R * 0.6) && dHypot(x, z) < R - (r > FISH.poolR ? r + 2 : r * 1.35 + 4);
  // (1.69) Ko Ko: "Better fishing locations". The first pool lies by the way in (a short walk from the map's first
  // portal, or from the middle of a home), so it is found at once; the other, deep in the map.
  const from = map.safe ? { x: 0, z: 0 } : (map.portals || [])[0] || { x: 0, z: 0 };
  for (let i = 0; i < 500 && out.length < 1; i++) {
    const a = rnd() * 6.283185307179586, d = r > FISH.poolR ? 17 + 6 * rnd() : 9 + 7 * rnd(), x = from.x + dCos(a) * d, z = from.z + dSin(a) * d;
    if (fits(x, z)) out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r, water });
  }
  for (let i = 0; i < 900 && out.length < want; i++) {
    const a = rnd() * 6.283185307179586, d = (0.22 + 0.56 * rnd()) * R, x = dCos(a) * d, z = dSin(a) * d;
    if (fits(x, z)) out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r, water });
  }
  return out;
}

/**
 * (2.68.0) A thicket on the bank of every pool out in the world, to fish from unseen. Ko Ko, 26 December 2026: "it was really annoying to get rid of the nearby bugs so i can start fishing and they keep
 * respawning and drawing aggro. Maybe it would be good to add a bush near the fishing spots so players can fish in peace". The same brush as beside the road (sim/maps.js), in casting reach of
 * the water, and as far from where the enemies stand as the bank allows. Added to the map as it is built; `bank`: which pool's.
 */
export function bankBrush(map, brushR) {
  if (map.safe || map.wishkeep || map.theme === 'town') return;
  const R = map.radius, pools = (map.fishPools = poolsOf(map, R)), solid = (map.obstacles || []).filter((o) => o.kind !== 'tree' && o.kind !== 'rock');
  pools.forEach((q, n) => {
    let best = null, bs = -1e9;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, x = q.x + dCos(a) * (q.r + 2.9), z = q.z + dSin(a) * (q.r + 2.9);
      if (dHypot(x, z) > R - 3 || solid.some((o) => dHypot(o.x - x, o.z - z) < (o.r || Math.max(o.hw || 0, o.hd || 0) || 1) + brushR + 0.4) || (map.portals || []).some((g) => dHypot(g.x - x, g.z - z) < (g.r || 2) + brushR + 1.5)) continue;
      let near = 14; for (const s of map.spawns || []) near = Math.min(near, dHypot(s.x - x, s.z - z)); // (away from their ground)
      if (near > bs + 1e-9) { bs = near; best = { x, z, a }; }
    }
    if (!best) return;
    const x = Math.round(best.x * 10) / 10, z = Math.round(best.z * 10) / 10, O = map.obstacles;
    for (let k = O.length - 1; k >= 0; k--) if ((O[k].kind === 'tree' || O[k].kind === 'rock') && dHypot(O[k].x - x, O[k].z - z) < O[k].r + brushR + 0.6) O.splice(k, 1);
    O.push({ kind: 'brush', shape: 'circle', soft: true, id: `bank${n}`, bank: n, name: 'Brush', x, z, r: brushR, turn: dAtan2(q.z - z, q.x - x) });
  });
}

/** Where the marker is on the bar (0..1) when `f` of the pull has passed, by how it moves: 0 across, 1 there and back, 2 slow then fast. */
export const pullPos = (kind, f) => { const x = Math.max(0, Math.min(1, f)); return kind === 1 ? (x < 0.5 ? x * 2 : 2 - x * 2) : kind === 2 ? x * x : x; };

export const fishMethods = {
  /** This map's pools. */
  pools() {
    const id = this.map && this.mode === 'explore' ? this.map.id : null;
    if (this._poolMap !== id) {
      this._poolMap = id; this._pools = id ? poolsOf(this.map, this.radius) : [];
      for (const o of (id && this.map.obstacles) || []) if (o.bank != null && this._pools[o.bank]) this._pools[o.bank].bush = { x: o.x, z: o.z }; // (2.68.0) where to stand and not be seen
    }
    return this._pools;
  },
  fishState(p = this.player) {
    if (!p.fish || !p.fish.caught) p.fish = cleanFish(p.fish);
    return p.fish;
  },
  /** The interact key by a pool: cast; while it bites: hook it; while waiting: reel in (nothing caught). */
  fishCommand() {
    const p = this.player;
    if (!p || p.dead || this.mode !== 'explore' || this.trial) return;
    if (!p.angler) return; // (2.4) Ko Ko: fishing was "unexplained": it comes with an angler's quest, which shows how
    const F = p.fishing;
    if (F) return F.state === 'bite' || F.state === 'fight' ? this.fishHook(p) : this.fishStop(p, 'reeled');
    // (1.74.29) Ko Ko: "disable fishing during combat (with 2 seconds of buffer)", "should have a notification": no cast
    // while you have struck or been struck in the last 2 seconds, or an enemy that has noticed you is within 12 m
    if (this.fishBusy(p)) { this.emit('fishNo', { why: 'combat', pid: this.cur ? this.cur.pid : 0 }); return; }
    let pool = null, bd = 1e9;
    for (const q of this.pools()) { const d = dHypot(q.x - p.x, q.z - p.z) - q.r; if (d <= FISH.reach && d < bd) { pool = q; bd = d; } }
    if (!pool) return;
    // the float lands a little way in from the bank, on her side of the pool
    const d = dHypot(pool.x - p.x, pool.z - p.z) || 1, k = Math.max(0, pool.r * 0.45) / d;
    const bx = pool.x - (pool.x - p.x) * k, bz = pool.z - (pool.z - p.z) * k;
    const r = this.rng();
    p.moveTarget = null; p.targetId = null;
    p.fishing = { state: 'wait', t: FISH.wait[0] + (FISH.wait[1] - FISH.wait[0]) * r, x: bx, z: bz, px: p.x, pz: p.z, hp: p.hp, water: pool.water, map: this.map.id };
    this.fishState(p).casts++;
    this.emit('fishCast', { x: p.x, z: p.z, bx, bz, pid: this.cur ? this.cur.pid : 0 });
  },
  /** (1.74.29) In a fight, for fishing: struck or struck at within FISH.combatGap seconds, or an enemy on to you near. */
  fishBusy(p) {
    if (this.time - (p.combatAt ?? -1e9) < FISH.combatGap) return true;
    for (const e of this.enemies) if (!e.dead && e.aggro && !e.def.passive && dHypot(e.x - p.x, e.z - p.z) < 12) return true;
    return false;
  },
  fishStop(p, why) {
    if (!p.fishing) return;
    p.fishing = null;
    if (why !== 'struck') p.calmUntil = this.time + 4; // (2.50.1) a moment to cast again before auto-attack looks round
    this.emit('fishStop', { why });
    this.emit('fishEnd', { pid: this.cur ? this.cur.pid : 0 }); // (public: the float comes in on everyone's screen)
  },
  /** Each step: the wait, the bite, the one that got away; walking off or being struck ends it. */
  fishTick(p, dt) {
    const F = p.fishing;
    if (!F) return;
    if (p.dead || dHypot(p.x - F.px, p.z - F.pz) > 0.6) return this.fishStop(p, 'moved');
    if (p.hp < F.hp - 0.5) return this.fishStop(p, 'struck');
    F.hp = p.hp;
    F.t -= dt;
    if (F.t > 0) return;
    if (F.state === 'wait') this.fishPull(p, 'bite', 0, 1);
    else this.fishStop(p, 'away');
  },
  /** A pull begins: the bite (0), or the fish fighting (1, 2). The sweet spot and the way the marker moves are this pull's own. */
  fishPull(p, state, stage, of) {
    const F = p.fishing, w = FISH.zones[stage], a = 0.22 + this.rng() * (1 - w - 0.26), kind = Math.floor(this.rng() * 3) % 3;
    F.state = state; F.stage = stage; F.of = of; F.win = FISH.windows[stage]; F.t = F.win; F.zone = [Math.round(a * 1000) / 1000, Math.round((a + w) * 1000) / 1000]; F.kind = kind;
    const pw = w * FISH.perfect, pa = a + (w - pw) / 2; F.best = [Math.round(pa * 1000) / 1000, Math.round((pa + pw) * 1000) / 1000]; // (1.71.3) the Perfect band, in the middle of the Good
    this.emit(state === 'bite' ? 'fishBite' : 'fishFight', { x: F.x, z: F.z, secs: F.win, zone: F.zone, best: F.best, kind, stage, of, rarity: F.rarity, pid: this.cur ? this.cur.pid : 0 });
  },
  /**
   * A press while it bites or fights. The bite: any press in time hooks it, one in the sweet spot is a perfect hook
   * (better fish). A fish of some weight then fights: each further pull must be pressed IN its sweet spot, or it
   * throws the hook. The last pull lands it.
   */
  fishHook(p) {
    const F = p.fishing, J = this.fishState(p);
    if (!F || (F.state !== 'bite' && F.state !== 'fight')) return;
    const pos = pullPos(F.kind, 1 - F.t / F.win), inZone = pos >= F.zone[0] && pos <= F.zone[1];
    const best = F.best && pos >= F.best[0] && pos <= F.best[1], grade = best ? 'perfect' : inZone ? 'good' : 'bad';
    const pid = this.cur ? this.cur.pid : 0;
    this.emit('fishPress', { grade, x: F.x, z: F.z, pid, fight: F.state === 'fight' }); // (1.71.3) said at once, on every press
    F.worst = grade === 'bad' || F.worst === 'bad' ? 'bad' : grade === 'good' || F.worst === 'good' ? 'good' : 'perfect'; // (1.71.4) the catch's own grade: its worst press
    if (F.state === 'fight') {
      if (grade === 'bad') { F.slack = (F.slack || 0) + 1; if (F.slack >= FISH.slack) return this.fishStop(p, 'thrown'); }
      if (grade === 'perfect') F.perf++;
      if (F.stage + 1 < F.of) return this.fishPull(p, 'fight', F.stage + 1, F.of);
      return this.fishLand(p, FISH_BY_ID[F.fish], F.perf >= F.of);
    }
    const perfect = grade === 'perfect', O = FISH.odds, by = FISH.gradeBy[grade];
    const table = [['common', O.common], ['rare', O.rare * by], ['epic', O.epic * by], ['chest', O.chest * by], ['mythic', O.mythic * by], ['immortal', O.immortal * by]];
    let total = 0; for (const t of table) total += t[1];
    let r = this.rng() * total, what = 'common';
    for (const t of table) { r -= t[1]; if (r <= 0) { what = t[0]; break; } }
    if (what === 'chest') {
      p.fishing = null;
      this.emit('fishEnd', { pid });
      const tier = this.rng() < FISH.chestGilded ? 'gilded' : 'wooden';
      if (this.addChestAt) this.addChestAt(p.x + (F.x - p.x) * 0.35, p.z + (F.z - p.z) * 0.35, tier);
      this.questEvent('fish', { chest: true }); // (2.4) the angler's quest
      return void this.emit('fishCaught', { chest: tier, perfect, grade: F.worst, x: F.x, z: F.z, pid });
    }
    const rarity = { common: 0, rare: 1, epic: 2, mythic: 3, immortal: 4 }[what];
    const kinds = FISHES.filter((x) => x.rarity === rarity && (x.water === F.water || x.water === null) && (!x.map || x.map === F.map));
    const K = kinds[Math.floor(this.rng() * kinds.length) % kinds.length];
    F.fish = K.id; F.rarity = rarity; F.perf = perfect ? 1 : 0;
    const of = FISH.pulls[rarity];
    if (of > 1) return this.fishPull(p, 'fight', 1, of);
    this.fishLand(p, K, perfect);
  },
  /** Landed: what it pays. `perfect`: every pull was in its sweet spot (a longer fish). */
  fishLand(p, K, perfect) {
    const F = p.fishing, J = this.fishState(p), rarity = K.rarity, pid = this.cur ? this.cur.pid : 0, grade = F.worst || (perfect ? 'perfect' : 'good');
    p.fishing = null;
    this.emit('fishEnd', { pid });
    // its length: mostly middling, a perfect catch a little longer
    const u = (this.rng() + this.rng() + (perfect ? 1 : this.rng())) / 3, cm = Math.round(K.cm[0] + (K.cm[1] - K.cm[0]) * u);
    const had = J.caught[K.id], first = !had, record = !had || cm > had[1];
    J.caught[K.id] = [(had ? had[0] : 0) + 1, Math.max(cm, had ? had[1] : 0)];
    const gold = Math.round((12 + p.level * 3) * FISH.gold[rarity]);
    p.gold += gold;
    const plums = FISH.plums[rarity];
    if (plums && this.wyrmState) { const S = this.wyrmState(p); S.food = (S.food || 0) + plums; if (this.shopSync) this.shopSync(p); }
    let tokens = 0;
    if (first) { tokens = FISH.tokens[rarity]; if (this.shopEarn) this.shopEarn(tokens, 'fish'); p.fishAt = 0; this.recalcStats(); }
    if (rarity >= 3 && this.addChestAt) this.addChestAt(p.x + (F.x - p.x) * 0.35, p.z + (F.z - p.z) * 0.35, rarity >= 4 ? 'radiant' : 'gilded');
    this.questEvent('fish', { id: K.id }); // (2.4) the angler's quest
    this.emit('fishCaught', { id: K.id, name: K.name, rarity, cm, first, record, perfect, grade, gold, plums, tokens, x: F.x, z: F.z, pid });
  },
};
