import { cleanWyrms } from './wyrms.js'; // (1.61)
// (1.46) The Wishing Shop. Ko Ko, 9 December 2026: "Have a gacha shop in pause menu. tokens for shop earned in game
// (shared throughout account) (dedicated page for the shop, think cash shop from maplestory)".
//
// What it is, and the lines it does not cross:
//   - Wish Tokens are earned only by playing (TOKENS below). There is no way to buy them: no real money touches this.
//   - Every prize is a look: a weapon glow, a title, a cursor colour. (1.48) Ko Ko: "players should get small amount of
//     power from unlocking cosmetics to motivate players to push for them". So a look that is WORN gives a little
//     (LOOK_STATS below; one glow and one title are worn at a time). Common looks give filler (health, attack speed,
//     ability haste); rarer and harder-won ones give attack, crit chance or crit damage; the Legendary glow +25% attack.
//   - The odds are data (SHOP.odds) and the page prints them. A rare-or-better prize is certain within SHOP.pity
//     draws, and a prize you already own gives tokens back (SHOP.dupe), so no draw is ever worth nothing.
//   - Tokens and prizes belong to the account: `player.shop`, carried like the Wishkeep (main.js, net/shards.js,
//     game-server/accounts.mjs), so every hero of the account has them.
export const SHOP = {
  pull: 10, ten: 90, // a draw; ten at once (one free)
  odds: { common: 0.6, rare: 0.3, epic: 0.09, legend: 0.01 },
  pity: 20, // by the 20th draw without one, an epic (or the legend) is certain
  dupe: { common: 3, rare: 5, epic: 10, legend: 30 }, // tokens back for a prize already owned
  cap: 99999,
};
/** What playing earns. `big`: a boss of the endgame (level 100 and beyond). */
export const TOKENS = { boss: 2, big: 5, level10: 5, job: 100 }; // (1.51) job: a Job Advancement
export const RARITIES = ['common', 'rare', 'epic', 'legend'];
export const RARITY_NAME = { common: 'Common', rare: 'Rare', epic: 'Epic', legend: 'Legendary' };

const glow = (id, name, color, rarity) => ({ id: 'glow:' + id, kind: 'glow', ref: id, name: name + ' glow', color, rarity, note: 'A weapon glow for every hero of the account.' });
const title = (id, name, rarity) => ({ id: 'title:' + id, kind: 'title', ref: id, name: `"${name}"`, title: name, rarity, note: 'A title under your name, for every hero of the account.' });
const cursor = (id, name, hex, rarity) => ({ id: 'cursor:' + id, kind: 'cursor', ref: id, name: name + ' cursor', hex, rarity, note: 'A cursor colour (Settings, Cursor).' });
export const PRIZES = [
  glow('rose', 'Rosewater', 0xff9ac0, 'common'), glow('mint', 'Mint', 0x9affc8, 'common'), glow('sky', 'Clear Sky', 0x8ac8ff, 'common'),
  glow('amber', 'Amber', 0xffc060, 'common'), glow('lilac', 'Lilac', 0xc8a8ff, 'common'), glow('moss', 'Moss', 0xa8d060, 'common'),
  cursor('coral', 'Coral', '#ff8a70', 'common'), cursor('ice', 'Ice', '#bfe8ff', 'common'),
  glow('seafoam', 'Seafoam', 0x5affd8, 'rare'), glow('sunset', 'Sunset', 0xff7a5a, 'rare'), glow('orchid', 'Orchid', 0xe070ff, 'rare'), glow('lime', 'Limelight', 0xb8ff3a, 'rare'),
  title('fortunate', 'the Fortunate', 'rare'), title('stargazer', 'Stargazer', 'rare'), cursor('lime', 'Limelight', '#b8ff3a', 'rare'),
  glow('redmoon', 'Red Moon', 0xff2a3a, 'epic'), glow('deepwater', 'Deepwater', 0x2a6aff, 'epic'), glow('starmetal', 'Starmetal', 0xe8f0ff, 'epic'),
  title('wishbound', 'Wishbound', 'epic'), cursor('aurora', 'Aurora', '#7affd0', 'epic'),
  glow('aurora', 'Aurora', 0x7affd0, 'legend'), title('onceinalifetime', 'Once in a Lifetime', 'legend'),
];
export const PRIZE_BY_ID = Object.fromEntries(PRIZES.map((p) => [p.id, p]));
export const prizesOf = (rarity) => PRIZES.filter((p) => p.rarity === rarity);

// ---- (1.49) What a worn look gives. Ko Ko, 9 December 2026: "power from cosmetics can include other stats other than
// crit and atk dmg. common cosmetics can give filler stats like hp, atk speed, ability haste etc to add flavour.
// rarer or harder to obtain cosmetics should give strong stats like atk, crit rate crit dmg etc."
// A hero wears one weapon glow and one title, so two of these at most. Fields: hp, as, ad, critDmg (0.04 is +4%),
// haste and crit (points). No move speed: he has said excess speed makes the game dull.
const FILL = [{ hp: 0.04 }, { as: 0.04 }, { haste: 8 }];
export const LOOK_STATS = {
  glow: {
    // the Wishing Shop's
    rose: { hp: 0.04 }, mint: { as: 0.04 }, sky: { haste: 8 }, amber: { hp: 0.04 }, lilac: { haste: 8 }, moss: { as: 0.04 },
    seafoam: { ad: 0.05 }, sunset: { ad: 0.05 }, orchid: { crit: 4 }, lime: { critDmg: 0.1 },
    redmoon: { ad: 0.1 }, deepwater: { crit: 8 }, starmetal: { critDmg: 0.2 },
    aurora: { ad: 0.25 },
    // earned by deeds: the harder the deed, the stronger
    star: { ad: 0.05 }, thrice: { crit: 4 }, afterlight: { critDmg: 0.1 }, tearlight: { ad: 0.05 }, wishkeep: { crit: 4 }, rift: { ad: 0.05 },
    evermore: { ad: 0.1 }, eternal: { critDmg: 0.2 }, primordial: { crit: 8 }, echoed: { ad: 0.1 }, crownlight: { ad: 0.1 },
  },
  title: {
    shop_fortunate: { crit: 4 }, shop_stargazer: { ad: 0.05 }, shop_wishbound: { ad: 0.1 }, shop_onceinalifetime: { crit: 10, critDmg: 0.3 },
    sleepless: { crit: 4 }, afterwish: { ad: 0.05 }, starfavoured: { critDmg: 0.1 }, hunter: { ad: 0.05 }, sealer: { crit: 4 },
    nightwalker: { crit: 8 }, limitless: { ad: 0.1 }, rankbreaker: { ad: 0.1 }, dreadless: { critDmg: 0.2 }, sovereign: { ad: 0.1 }, bane: { crit: 8 },
  },
};
/** What wearing this glow or title gives (one not listed gives a small filler stat, by its name). */
export function lookStat(kind, id) {
  const T = LOOK_STATS[kind] || {};
  if (T[id]) return T[id];
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return FILL[h % FILL.length];
}
const ZERO = () => ({ ad: 0, crit: 0, critDmg: 0, hp: 0, as: 0, haste: 0 });
/** The power of the looks this hero wears. `titleOk(p, id)`: may they wear that title? */
export function lookPower(p, titleOk) {
  const out = ZERO();
  const add = (z) => { for (const k in z) out[k] += z[k]; };
  if (p && p.glow && Array.isArray(p.glows) && p.glows.includes(p.glow)) add(lookStat('glow', p.glow));
  if (p && p.title && (!titleOk || titleOk(p, p.title))) add(lookStat('title', p.title));
  return out;
}
const pcs = (x) => `${Math.round(x * 100)}%`;
/** A look's power in words: "+5% attack". */
export function powerText(z) {
  const parts = [];
  if (z.ad) parts.push(`+${pcs(z.ad)} attack`);
  if (z.crit) parts.push(`+${z.crit}% crit chance`);
  if (z.critDmg) parts.push(`+${pcs(z.critDmg)} crit damage`);
  if (z.hp) parts.push(`+${pcs(z.hp)} health`);
  if (z.as) parts.push(`+${pcs(z.as)} attack speed`);
  if (z.haste) parts.push(`+${z.haste} ability haste`);
  return parts.join(', ');
}
/** In words, what wearing this prize gives ('' for a cursor colour: it is the player's, not the hero's). */
export const prizePower = (z) => (z.kind === 'cursor' ? '' : `Worn: ${powerText(lookStat(z.kind, z.kind === 'title' ? 'shop_' + z.ref : z.ref))}`);

/** The account's shop record, made safe: { tokens, owned: [prize ids], pity, pulls }. */
export function cleanShop(s) {
  const n = (v) => Math.max(0, Math.min(SHOP.cap, Math.floor(Number(v) || 0)));
  const owned = Array.isArray(s && s.owned) ? [...new Set(s.owned.map(String).filter((id) => PRIZE_BY_ID[id]))] : [];
  return { tokens: n(s && s.tokens), owned, pity: Math.min(SHOP.pity, n(s && s.pity)), pulls: n(s && s.pulls), wyrms: cleanWyrms(s && s.wyrms) }; // (1.61) and the account's wyrms (sim/wyrms.js)
}
export const shopHas = (p, id) => !!(p && p.shop && Array.isArray(p.shop.owned) && p.shop.owned.includes(id));

/** One draw's rarity: `r` in [0, 1), `pity` draws since the last epic or better. */
export function rarityFor(r, pity) {
  if (pity + 1 >= SHOP.pity) return r < SHOP.odds.legend / (SHOP.odds.legend + SHOP.odds.epic) ? 'legend' : 'epic';
  let acc = 0;
  for (const k of ['legend', 'epic', 'rare', 'common']) { acc += SHOP.odds[k]; if (r < acc) return k; }
  return 'common';
}

export const shopMethods = {
  shopOf(p = this.player) { if (!p.shop || !Array.isArray(p.shop.owned)) p.shop = cleanShop(p.shop); return p.shop; },
  /** Tokens for something done in play. */
  shopEarn(n, why) {
    const p = this.player;
    if (!(n > 0) || this.trial) return;
    const S = this.shopOf(p);
    S.tokens = Math.min(SHOP.cap, S.tokens + n);
    this.emit('tokens', { n, why, total: S.tokens, x: p.x, z: p.z });
  },
  /** Draw `n` prizes (1 or 10). */
  shopPull(n) {
    const p = this.player, S = this.shopOf(p), ten = Number(n) === 10, cost = ten ? SHOP.ten : SHOP.pull, count = ten ? 10 : 1;
    if (this.trial) return;
    if (S.tokens < cost) { this.emit('shopShort', { need: cost, have: S.tokens }); return; }
    S.tokens -= cost;
    const results = [];
    for (let i = 0; i < count; i++) {
      const rarity = rarityFor(this.rng(), S.pity), pool = prizesOf(rarity);
      const prize = pool[Math.floor(this.rng() * pool.length) % pool.length];
      S.pity = rarity === 'epic' || rarity === 'legend' ? 0 : S.pity + 1;
      S.pulls++;
      const dupe = S.owned.includes(prize.id), back = dupe ? SHOP.dupe[rarity] : 0;
      if (dupe) S.tokens = Math.min(SHOP.cap, S.tokens + back); else S.owned.push(prize.id);
      results.push({ id: prize.id, rarity, dupe, back });
    }
    this.shopSync(p);
    this.emit('shopPulled', { results, tokens: S.tokens, pity: S.pity });
  },
  /** What the account owns, given to this hero: its glows join the hero's own. */
  shopSync(p = this.player) {
    const S = this.shopOf(p);
    for (const id of S.owned) { const z = PRIZE_BY_ID[id]; if (z && z.kind === 'glow' && p.glows && !p.glows.includes(z.ref)) p.glows.push(z.ref); }
  },
};
