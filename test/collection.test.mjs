// (1.66) Every look a hero has gives a sliver (sim/shop.js ownStat, collectionPower).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { PRIZES, LOOK_STATS, OWN_STATS, ownStat, collectionPower, lookStat } from '../src/sim/shop.js';
import { GLOW_IDS } from '../src/sim/cosmetics.js';
import { TITLES } from '../src/sim/titles.js';
import { STICKERS } from '../src/sim/emotes.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const one = (z) => { const k = Object.keys(z); return k.length === 1 ? [k[0], z[k[0]]] : [null, 0]; };
{ // every look gives exactly one small thing
  const all = [...GLOW_IDS.map((id) => ['glow', id]), ...TITLES.map((T) => ['title', T.id]), ...STICKERS.filter((s) => !s.free).map((s) => ['sticker', s.id]), ...PRIZES.filter((z) => z.kind === 'cursor').map((z) => ['cursor', z.ref])].filter(([, id]) => !/^(month\d|feat_)/.test(id)); // (2.64.0) but the Feat of the Month's, which are looks and nothing else (test/feats.test.mjs)
  ok(all.length > 60 && all.every(([k, id]) => { const [key, v] = one(ownStat(k, id)); return key && OWN_STATS[key].includes(v); }), 'every glow, title, sticker and cursor colour gives one stat from the table', String(all.length));
  ok(all.every(([k, id]) => { const [key, v] = one(ownStat(k, id)); return key === 'crit' ? v <= 2 : key === 'haste' ? v <= 18 : v <= 0.06; }), 'and each is a sliver (3% attack at the very most)');
  ok(GLOW_IDS.filter((id) => LOOK_STATS.glow[id]).every((id) => Object.keys(ownStat('glow', id))[0] === Object.keys(lookStat('glow', id))[0]), 'owned, a look gives the kind of stat it gives worn');
  ok(ownStat('glow', 'aurora').ad === 0.03 && ownStat('glow', 'rose').hp === 0.01 && ownStat('glow', 'redmoon').ad === 0.02 && ownStat('title', 'shop_fortunate').crit === 1, 'sized by how hard it is to get: legendary 3%, epic 2%, common 1%');
  const full = collectionPower({ glows: GLOW_IDS, shop: { owned: PRIZES.map((z) => z.id) } }, TITLES.map((T) => T.id), STICKERS.filter((s) => !s.free).map((s) => s.id));
  ok(full.ad > 0.15 && full.ad < 0.4 && full.crit < 20 && full.critDmg < 0.5 && full.n === all.length, 'everything there is, owned: a real bonus, not a second gear set', JSON.stringify(full));
}
{ // it reaches the hero's stats, and wearing is still on top
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, level: 50 } });
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  const p = w.player, ad0 = p.stats.ad, hp0 = p.stats.maxHp;
  p.glows = [...new Set([...(p.glows || []), 'redmoon', 'rose'])]; w.recalcStats();
  ok(p.stats.ad > ad0 && p.stats.maxHp > hp0 && p.ownPower.n >= 2, 'two glows in the bag: a little attack and a little health, unworn', `${ad0}->${p.stats.ad} ${hp0}->${p.stats.maxHp}`);
  const ad1 = p.stats.ad; p.glow = 'redmoon'; w.recalcStats();
  ok(p.stats.ad > ad1, 'worn, it gives its larger bonus as well');
}
console.log(`collection: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
