// (1.46) The Wishing Shop. Ko Ko, 9 December 2026: "Have a gacha shop in pause menu. tokens for shop earned in game
// (shared throughout account) (dedicated page for the shop, think cash shop from maplestory)".
//
// What it is, and the lines it does not cross:
//   - Wish Tokens are earned only by playing (TOKENS below). There is no way to buy them: no real money touches this.
//   - Every prize is a look: a weapon glow, a title, a cursor colour. (1.48) Ko Ko: "players should get small amount of
//     power from unlocking cosmetics to motivate players to push for them (+5% atk, +25% atk for legendary cosmetics,
//     5% crit rate)". So a look that is WORN gives a little (LOOK_POWER): any weapon glow +5% attack, any title +5%
//     crit chance, a Legendary +25% attack. One glow and one title are worn at a time and the attack bonuses do not
//     add up (the larger counts), so the most looks can ever give is +25% attack and +5% crit chance. Looks earned
//     by deeds (the older glows and titles) give the same as a shop's Common: the shop is one way to them, not the only.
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
export const TOKENS = { boss: 2, big: 5, level10: 5 };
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

/** (1.48) What a worn look gives. Attack does not add up between the glow and the title: the larger counts. */
export const LOOK_POWER = { glow: { ad: 0.05 }, title: { crit: 5 }, legend: { ad: 0.25 } };
/** The power of the looks this hero wears: { ad (0.05 is +5%), crit (points) }. `titleOk(p, id)`: may they wear that title? */
export function lookPower(p, titleOk) {
  let ad = 0, crit = 0;
  if (p && p.glow && Array.isArray(p.glows) && p.glows.includes(p.glow)) {
    const z = PRIZE_BY_ID['glow:' + p.glow];
    ad = Math.max(ad, z && z.rarity === 'legend' && shopHas(p, z.id) ? LOOK_POWER.legend.ad : LOOK_POWER.glow.ad);
  }
  if (p && p.title && (!titleOk || titleOk(p, p.title))) {
    crit += LOOK_POWER.title.crit;
    const z = String(p.title).startsWith('shop_') ? PRIZE_BY_ID['title:' + String(p.title).slice(5)] : null;
    if (z && z.rarity === 'legend') ad = Math.max(ad, LOOK_POWER.legend.ad);
  }
  return { ad, crit };
}
/** In words, what wearing this prize gives ('' for a cursor colour: it is the player's, not the hero's). */
export const prizePower = (z) => (z.kind === 'cursor' ? '' : z.rarity === 'legend' ? `Worn: +${Math.round(LOOK_POWER.legend.ad * 100)}% attack${z.kind === 'title' ? ` and +${LOOK_POWER.title.crit}% crit chance` : ''}` : z.kind === 'glow' ? `Worn: +${Math.round(LOOK_POWER.glow.ad * 100)}% attack` : `Worn: +${LOOK_POWER.title.crit}% crit chance`);

/** The account's shop record, made safe: { tokens, owned: [prize ids], pity, pulls }. */
export function cleanShop(s) {
  const n = (v) => Math.max(0, Math.min(SHOP.cap, Math.floor(Number(v) || 0)));
  const owned = Array.isArray(s && s.owned) ? [...new Set(s.owned.map(String).filter((id) => PRIZE_BY_ID[id]))] : [];
  return { tokens: n(s && s.tokens), owned, pity: Math.min(SHOP.pity, n(s && s.pity)), pulls: n(s && s.pulls) };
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
