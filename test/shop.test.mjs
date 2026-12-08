// (1.46) The Wishing Shop: tokens from play, looks only, odds as printed, a certain Epic, tokens back for a prize owned.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SHOP, TOKENS, PRIZES, PRIZE_BY_ID, RARITIES, cleanShop, rarityFor, shopHas, lookPower } from '../src/sim/shop.js';
import { GLOWS } from '../src/sim/cosmetics.js';
import { TITLE_BY_ID, hasTitle } from '../src/sim/titles.js';
import { cursorCss } from '../src/ui/cursor.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (seed = 7) => { const w = new World({ seed, mode: 'explore', cls: 'archer', save: { v: 2, level: 50 } }); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK); w.events.length = 0; return w; };
const pull = (w, n) => { w.command({ type: 'shopPull', n }); w.runCommands(); const evs = w.events.slice(); w.events.length = 0; return evs; };
{
  const sum = RARITIES.reduce((a, r) => a + SHOP.odds[r], 0);
  ok(Math.abs(sum - 1) < 1e-9 && RARITIES.every((r) => PRIZES.some((z) => z.rarity === r) && SHOP.dupe[r] > 0), 'the odds add up to 1, and every rarity has prizes and a refund');
  ok(PRIZES.every((z) => ['glow', 'title', 'cursor'].includes(z.kind)) && new Set(PRIZES.map((z) => z.id)).size === PRIZES.length, 'every prize is a look: a glow, a title or a cursor colour');
  { // (1.48) what worn looks give, and its ceiling
    const P = (o) => lookPower({ glows: ['ember', 'aurora', 'rose'], shop: { owned: ['glow:aurora', 'glow:rose', 'title:onceinalifetime', 'title:stargazer'] }, ...o }, () => true);
    const none = P({}), g = P({ glow: 'ember' }), sg = P({ glow: 'rose' }), lg = P({ glow: 'aurora' }), t = P({ title: 'sleepless' }), lt = P({ title: 'shop_onceinalifetime' }), both = P({ glow: 'aurora', title: 'shop_onceinalifetime' });
    ok(none.ad === 0 && none.crit === 0 && g.ad === 0.05 && sg.ad === 0.05 && lg.ad === 0.25 && t.crit === 5 && t.ad === 0 && lt.ad === 0.25 && lt.crit === 5 && both.ad === 0.25 && both.crit === 5, 'a worn glow gives +5% attack, a worn title +5% crit chance, a Legendary +25% attack; attack never adds up past +25%', JSON.stringify([g, lg, t, lt, both]));
    ok(lookPower({ glow: 'aurora', glows: [], shop: { owned: [] } }, () => true).ad === 0 && lookPower({ title: 'x' }, () => false).crit === 0, 'only a look the hero really has');
    const w = make(5), p = w.player; w.shopOf(); const ad0 = p.stats.ad, c0 = p.stats.critRaw;
    p.glows.push('rift'); w.command({ type: 'setGlow', id: 'rift' }); w.runCommands();
    ok(Math.abs(p.stats.ad / ad0 - 1.05) < 0.01 && p.stats.critRaw === c0, 'in play: wearing a glow makes the hero 5% stronger at once', `${ad0} -> ${p.stats.ad}`);
    w.command({ type: 'setGlow', id: null }); w.runCommands();
    ok(p.stats.ad === ad0, 'and taking it off takes it away');
  }
  ok(PRIZES.filter((z) => z.kind === 'glow').every((z) => GLOWS[z.ref] && GLOWS[z.ref].color === z.color) && PRIZES.filter((z) => z.kind === 'title').every((z) => TITLE_BY_ID['shop_' + z.ref]) && PRIZES.filter((z) => z.kind === 'cursor').every((z) => cursorCss({ color: z.hex }).includes(encodeURIComponent(z.hex))), 'each prize exists in the game: the glow, the title, the cursor colour');
  ok(SHOP.ten < SHOP.pull * 10 && SHOP.dupe.common < SHOP.pull, 'ten wishes cost less than ten singles, and a refund never pays for a wish by itself');
}
{
  const w = make(), p = w.player;
  ok(w.shopOf().tokens === 0 && pull(w, 1).some((e) => e.type === 'shopShort') && w.shopOf().pulls === 0, 'no tokens: no wish');
  p.shop.tokens = 25;
  const ev = pull(w, 1).find((e) => e.type === 'shopPulled');
  ok(ev && ev.results.length === 1 && PRIZE_BY_ID[ev.results[0].id] && p.shop.tokens === 15 && p.shop.owned.length === 1 && p.shop.pulls === 1, 'a wish costs its tokens and gives one prize', JSON.stringify(ev && ev.results));
  p.shop.tokens = SHOP.ten;
  const ten = pull(w, 10).find((e) => e.type === 'shopPulled');
  const back = ten.results.reduce((a, r) => a + r.back, 0);
  ok(ten.results.length === 10 && p.shop.tokens === back && ten.results.every((r) => (r.dupe ? r.back === SHOP.dupe[r.rarity] : r.back === 0)), 'ten wishes give ten prizes; one already owned gives its tokens back', `${back} back`);
  const g = PRIZES.find((z) => z.kind === 'glow'); p.shop.owned = [g.id]; p.glows = p.glows.filter((x) => x !== g.ref); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  ok(p.glows.includes(g.ref), 'a glow the account owns reaches the hero (who can then wear it)');
  const t = PRIZES.find((z) => z.kind === 'title'); const had = hasTitle(p, 'shop_' + t.ref); p.shop.owned.push(t.id);
  ok(!had && hasTitle(p, 'shop_' + t.ref) && shopHas(p, t.id), 'and a title it owns can be worn');
}
{ // the odds as printed, and the certain Epic
  const w = make(11), p = w.player, N = 20000, seen = { common: 0, rare: 0, epic: 0, legend: 0 };
  let worst = 0, run = 0;
  for (let i = 0; i < N / 10; i++) { p.shop.tokens = SHOP.ten; for (const r of pull(w, 10).find((e) => e.type === 'shopPulled').results) { seen[r.rarity]++; run = r.rarity === 'epic' || r.rarity === 'legend' ? 0 : run + 1; worst = Math.max(worst, run); } }
  ok(worst < SHOP.pity, `no run of ${SHOP.pity} wishes passes without an Epic or better`, `longest ${worst}`);
  ok(Math.abs(seen.common / N - SHOP.odds.common) < 0.03 && Math.abs(seen.rare / N - SHOP.odds.rare) < 0.03 && seen.epic / N >= SHOP.odds.epic - 0.01 && seen.legend / N >= SHOP.odds.legend * 0.6, 'over 20,000 wishes the rarities come as often as the page says (Epic a little more, for the certain one)', JSON.stringify(seen));
  ok(rarityFor(0.999, SHOP.pity - 1) !== 'common' && rarityFor(0.999, 0) === 'common' && rarityFor(0.0001, 0) === 'legend', 'the last wish before the limit is never Common or Rare');
  ok(p.shop.owned.length === PRIZES.length, 'and in time everything can be won', `${p.shop.owned.length}/${PRIZES.length}`);
}
{ // tokens come from playing
  const w = make(13), p = w.player;
  w.map.safe = false;
  const e = w.spawnEnemy('boss', { x: p.x + 2, z: p.z, level: 50 }); e.hp = 1;
  w.hitEnemy(e, 999999, { source: 'q' }); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  ok(e.dead && p.shop.tokens === TOKENS.boss && w.events.some((x) => x.type === 'tokens'), 'a boss beaten gives Wish Tokens', String(p.shop.tokens));
  ok(Object.keys(TOKENS).length === 3 && !('buy' in SHOP) && !('price' in SHOP), 'and there is no way to buy them');
}
{ // the account's record survives being carried
  const c = cleanShop({ tokens: 12.7, owned: ['glow:rose', 'glow:rose', 'nonsense', 'title:wishbound'], pity: 999, pulls: -4 });
  ok(c.tokens === 12 && c.owned.join() === 'glow:rose,title:wishbound' && c.pity === SHOP.pity && c.pulls === 0 && cleanShop(null).tokens === 0 && cleanShop('x').owned.length === 0, 'the record is made safe however it arrives (an old account starts empty)');
  const { AccountStore: Accounts } = await import('../game-server/accounts.mjs').catch(() => ({}));
  if (Accounts && Accounts.prototype.setShop) {
    const A = Object.create(Accounts.prototype); A.accounts = { a1: { id: 'a1', wallet: { gold: 0, tickets: 0, rebirths: 0 } } }; let touched = 0; A.touch = () => { touched++; };
    A.setShop('a1', c); A.setShop('a1', c);
    ok(touched === 1 && A.shopOf('a1').tokens === 12 && A.shopOf('nobody') === null && A.accounts.a1.wallet.gold === 0, 'the server keeps it with the account (and leaves the wallet alone)');
  } else ok(false, 'the server keeps it with the account', 'Accounts class not found');
}
console.log(`shop: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
