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
import { dCos, dSin, dHypot } from './dmath.js';
import { OWN_STATS } from './shop.js';

export const FISH_RARITY = ['Common', 'Rare', 'Epic', 'Mythic', 'Immortal'];
export const FISH_COLOR = ['#c9c2ae', '#5aa8ff', '#b07aff', '#ff8a3a', '#ff4a5c'];
export const FISH = {
  reach: 3.2, // how far from a pool's edge a cast can be made
  wait: [2.4, 5.6], // seconds until the bite
  window: 1.3, perfect: 0.36, // the bite lasts this long; hooked with this little left, it is a perfect catch
  // one cast in a hundred, by what comes up (a perfect hook: everything but a Common is `perfectBy` times likelier)
  odds: { common: 60, rare: 25, epic: 9.6, chest: 4, mythic: 1.2, immortal: 0.2 }, perfectBy: 1.6,
  gold: [0.5, 1.5, 4, 12, 40], // times (12 + 3 a level)
  plums: [0, 1, 2, 5, 12], tokens: [1, 2, 4, 10, 25], // Ember Plums a fish; Wish Tokens for a kind's first catch
  chestGilded: 0.25, // a waterlogged chest is Gilded this often (else wooden)
  pools: 2, poolR: 2.7,
};
/** Which water a map's pools hold. */
export const FISH_WATER = { town: 'meadow', greenwood: 'meadow', wishkeep: 'meadow', fen: 'marsh', hollow: 'marsh', ridge: 'ash', keep: 'ash', maw: 'ash', frost: 'cold', spire: 'cold', dunes: 'sand', sanctum: 'star', wilds: 'star', asterfell: 'star' };
export const WATER_NAME = { meadow: 'Meadow water', marsh: 'Marsh water', ash: 'Ash water', cold: 'Cold water', sand: 'Sand springs', star: 'Star water' };

const f = (id, name, water, rarity, stat, cm, text) => ({ id, name, water, rarity, stat, cm, text });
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
  let h = 2166136261;
  for (const ch of 'pool:' + map.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  const keep = [], R = radius || map.radius || 40, r = FISH.poolR;
  for (const g of map.portals || []) keep.push({ x: g.x, z: g.z, r: (g.r || 2) + 4 });
  for (const g of map.waystones || []) keep.push({ x: g.x, z: g.z, r: (g.r || 1.5) + 3 });
  if (map.waygate) keep.push({ x: map.waygate.x, z: map.waygate.z, r: (map.waygate.r || 3) + 4 });
  for (const o of map.obstacles || []) keep.push({ x: o.x, z: o.z, r: (o.r || Math.max(o.w || 0, o.h || 0, o.d || 0) / 2 || 1) + (o.kind === 'npc' ? 2.5 : 1.2) });
  const out = [], want = map.safe ? 1 : FISH.pools;
  const fits = (x, z) => !keep.some((k) => dHypot(k.x - x, k.z - z) < k.r + r * 1.35) && !out.some((k) => dHypot(k.x - x, k.z - z) < R * 0.6) && dHypot(x, z) < R - r * 1.35 - 4;
  // (1.69) Ko Ko: "Better fishing locations". The first pool lies by the way in (a short walk from the map's first
  // portal, or from the middle of a home), so it is found at once; the other, deep in the map.
  const from = map.safe ? { x: 0, z: 0 } : (map.portals || [])[0] || { x: 0, z: 0 };
  for (let i = 0; i < 500 && out.length < 1; i++) {
    const a = rnd() * 6.283185307179586, d = 9 + 7 * rnd(), x = from.x + dCos(a) * d, z = from.z + dSin(a) * d;
    if (fits(x, z)) out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r, water });
  }
  for (let i = 0; i < 900 && out.length < want; i++) {
    const a = rnd() * 6.283185307179586, d = (0.22 + 0.56 * rnd()) * R, x = dCos(a) * d, z = dSin(a) * d;
    if (fits(x, z)) out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r, water });
  }
  return out;
}

export const fishMethods = {
  /** This map's pools. */
  pools() {
    const id = this.map && this.mode === 'explore' ? this.map.id : null;
    if (this._poolMap !== id) { this._poolMap = id; this._pools = id ? poolsOf(this.map, this.radius) : []; }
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
    const F = p.fishing;
    if (F) return F.state === 'bite' ? this.fishHook(p) : this.fishStop(p, 'reeled');
    let pool = null, bd = 1e9;
    for (const q of this.pools()) { const d = dHypot(q.x - p.x, q.z - p.z) - q.r; if (d <= FISH.reach && d < bd) { pool = q; bd = d; } }
    if (!pool) return;
    // the float lands a little way in from the bank, on her side of the pool
    const d = dHypot(pool.x - p.x, pool.z - p.z) || 1, k = Math.max(0, pool.r * 0.45) / d;
    const bx = pool.x - (pool.x - p.x) * k, bz = pool.z - (pool.z - p.z) * k;
    const r = this.rng();
    p.moveTarget = null;
    p.fishing = { state: 'wait', t: FISH.wait[0] + (FISH.wait[1] - FISH.wait[0]) * r, x: bx, z: bz, px: p.x, pz: p.z, hp: p.hp, water: pool.water };
    this.fishState(p).casts++;
    this.emit('fishCast', { x: p.x, z: p.z, bx, bz, pid: this.cur ? this.cur.pid : 0 });
  },
  fishStop(p, why) {
    if (!p.fishing) return;
    p.fishing = null;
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
    if (F.state === 'wait') { F.state = 'bite'; F.t = FISH.window; this.emit('fishBite', { x: F.x, z: F.z, secs: FISH.window, perfect: FISH.perfect, pid: this.cur ? this.cur.pid : 0 }); }
    else this.fishStop(p, 'away');
  },
  /** Hooked while it bites: what comes up, and what it pays. */
  fishHook(p) {
    const F = p.fishing, J = this.fishState(p);
    if (!F || F.state !== 'bite') return;
    const perfect = F.t <= FISH.perfect, O = FISH.odds, by = perfect ? FISH.perfectBy : 1;
    const table = [['common', O.common], ['rare', O.rare * by], ['epic', O.epic * by], ['chest', O.chest * by], ['mythic', O.mythic * by], ['immortal', O.immortal * by]];
    let total = 0; for (const t of table) total += t[1];
    let r = this.rng() * total, what = 'common';
    for (const t of table) { r -= t[1]; if (r <= 0) { what = t[0]; break; } }
    p.fishing = null;
    const pid = this.cur ? this.cur.pid : 0;
    this.emit('fishEnd', { pid });
    if (what === 'chest') {
      const tier = this.rng() < FISH.chestGilded ? 'gilded' : 'wooden';
      if (this.addChestAt) this.addChestAt(p.x + (F.x - p.x) * 0.35, p.z + (F.z - p.z) * 0.35, tier);
      return void this.emit('fishCaught', { chest: tier, perfect, x: F.x, z: F.z, pid });
    }
    const rarity = { common: 0, rare: 1, epic: 2, mythic: 3, immortal: 4 }[what];
    const kinds = FISHES.filter((x) => x.rarity === rarity && (x.water === F.water || x.water === null));
    const K = kinds[Math.floor(this.rng() * kinds.length) % kinds.length];
    // its length: mostly middling, a perfect hook a little longer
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
    this.emit('fishCaught', { id: K.id, name: K.name, rarity, cm, first, record, perfect, gold, plums, tokens, x: F.x, z: F.z, pid });
  },
};
