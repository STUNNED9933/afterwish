// (2.108.0) The travelling merchant's shelf. Ko Ko, 31 Dec 2026: "the travelling merchant random gear is confusing now that our game has changed to focus of gear level", and
// "overall merchant needs an update like for the lucky star the description from the shop is confusing".
//
// - No more mystery gear: his pieces lie open, made for whoever is looking (their class, the best level they can wear), so the level, the flames and the stats are all known before a coin is spent.
//   The same piece is worked out from his seed on the server and on the screen, so what is seen is what is bought.
// - One of each ware on every visit, each with a sentence of its own that says what it does.
import { makeRng } from './rng.js';
import { GEAR_SLOTS, tierFor, makePiece, fitFlames } from './gear.js';

export const MERCHANT = {
  chance: 0.15, // on arriving at a map
  gap: 360, // at least this long between visits
  stay: 180,
  // gear: `rarity` is its colour, `boss` is boss gear (four flame lines, two tiers up). Gold is for a level 1 piece and grows with the piece's level.
  // (2.60.1) shards at what Crake asks for things like them
  stock: [
    { kind: 'gear', rarity: 3, gold: 450 },
    { kind: 'gear', rarity: 3, gold: 450 },
    { kind: 'gear', rarity: 4, tickets: 15 },
    { kind: 'gear', rarity: 5, boss: true, tickets: 25 },
    { kind: 'sigil', tickets: 20 },
    { kind: 'sand', n: [5, 9], goldEach: 220 },
    { kind: 'keys', n: [2, 4], goldEach: 650 },
    { kind: 'dust', n: [100, 160], goldEach: 8 },
    { kind: 'glass', tickets: 20, chance: 0.4 }, // only on some visits
  ],
  // (0.66) In a party everyone may buy every ware once. Buying from one merchant then keeps you from
  // buying from another for this long, so hopping between friends' worlds is not a farm.
  buyerCd: 300,
};

const priceAt = (level) => 1 + 0.1 * (Math.max(1, level) - 1);

/** What he sets out: `level` is the map's, for the wares; the gear waits for whoever looks at it. */
export function merchantStock(rng, level) {
  return MERCHANT.stock.filter((s) => !s.chance || rng() < s.chance).map((s) => {
    const n = s.n ? s.n[0] + Math.floor(rng() * (s.n[1] - s.n[0] + 1)) : 0;
    return { kind: s.kind, n, rarity: s.rarity || 0, boss: !!s.boss, gold: s.goldEach ? Math.round(s.goldEach * n * priceAt(level)) : s.gold || 0, tickets: s.tickets || 0, bought: {} };
  });
}

/** The piece on his shelf at `i`, for this hero. */
export function merchantPiece(mc, i, hero) {
  const s = mc.stock[i], tier = tierFor(hero.level || 1);
  // four pieces for four different slots, in an order of his own
  const deal = makeRng((mc.seed || 1) * 31 + 7), slots = GEAR_SLOTS.slice();
  for (let k = slots.length - 1; k > 0; k--) { const j = Math.floor(deal() * (k + 1)); [slots[k], slots[j]] = [slots[j], slots[k]]; }
  const at = mc.stock.slice(0, i).filter((x) => x.kind === 'gear').length;
  const rng = makeRng((mc.seed || 1) * 131 + i * 17 + tier);
  return fitFlames(rng, makePiece(rng, { slot: slots[at % slots.length], tier, cls: hero.cls, boss: s.boss }), s.rarity, hero.cls);
}

/** What the thing at `i` costs this hero: a piece's gold goes by the piece's own level. */
export function merchantPrice(mc, i, hero) {
  const s = mc.stock[i];
  return { gold: s.kind === 'gear' && s.gold ? Math.round((s.gold * priceAt(tierFor(hero.level || 1))) / 10) * 10 : s.gold, tickets: s.tickets };
}
