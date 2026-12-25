// (2.60.0) Shards and Wishdust have something to buy: Crake's stall (src/sim/oddments.js), and what the wallet says of them.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { ODDS, cleanOdds } from '../src/sim/oddments.js';
import { sourcesOf, usesOf } from '../src/sim/sources.js';
import { GLOWS, GLOW_IDS, SPEC_LOOKS, LEVEL_GLOWS } from '../src/sim/cosmetics.js';
import { COMPANIONS } from '../src/sim/companions.js';
import { titlesShown } from '../src/sim/titles.js';
let pass = 0, fail = 0;
const check = (name, ok, why = '') => { if (ok) pass++; else { fail++; console.log('FAIL', name, why); } };
const mk = (save) => { const w = new World({ seed: 5, mode: 'explore', cls: 'mage', save }); w.loadMap('town', 'start'); w.step(CONFIG.TICK); return w; };
const go = (w, c) => { w.events.length = 0; w.command(c); w.step(CONFIG.TICK); return w.events.slice(); };

const w = mk(), p = w.player;
p.tickets = 5000; p.dust = 9000; w.oddWeekNow = 7;
for (const o of ODDS) {
  const have = p[o.cur], want = o.week || 1;
  for (let i = 0; i < want + 2; i++) go(w, { type: 'oddTrade', id: o.id });
  check(`${o.id}: ${want} and no more`, have - p[o.cur] === want * o.cost, `${have - p[o.cur]} of ${want * o.cost}`);
}
check('what was traded for is there', p.starseal === 2 && p.misc.starfire === 4 && p.misc.ward === 1 && p.misc.sand >= 100 && p.misc.sigil === 3 && p.glows.includes('starglass') && p.glows.includes('wishlight'), JSON.stringify([p.starseal, p.misc, p.glows]));
w.oddWeekNow = 8;
check('a new week, a new stock', w.oddLeft('starseal') === 2 && w.oddLeft('starglass') === 0);
const d = p.tickets; w.loadMap('greenwood', 'town'); go(w, { type: 'oddTrade', id: 'starfire' });
check('only in a town', p.tickets === d);
const poor = mk(); poor.player.tickets = 3;
check('not without the shards', go(poor, { type: 'oddTrade', id: 'starfire' }).some((e) => e.type === 'cantAfford') && poor.player.tickets === 3);
check('an old save, a broken one', !Object.keys(cleanOdds(undefined, 3).n).length && !Object.keys(cleanOdds({ w: 2, n: { starseal: 1 } }, 3).n).length && cleanOdds({ w: 3, n: { starseal: 99, nope: 4 } }, 3).n.starseal === 2);

// the wallet: every currency is spent on something and comes from somewhere, and none of it is a system that has gone
const GONE = /Echo Ring|Bount(y|ies)|trainer|[Rr]ebirth|reborn|past life|World Tier|Nightmare|undefined|\bNaN\b|\[object/;
for (const k of ['gold', 'tickets', 'scrap', 'dust', 'keys']) {
  const a = usesOf(k), b = sourcesOf(k);
  check(`${k} is for something and comes from somewhere`, a.length > 0 && b.length > 0);
  check(`${k}: nothing that is gone`, ![...a, ...b].some((x) => GONE.test(x)), [...a, ...b].find((x) => GONE.test(x)));
}
for (const k of ['fragment', 'glass', 'sigil']) check(`${k}: nothing that is gone`, sourcesOf(k).length && !sourcesOf(k).some((x) => GONE.test(x)), sourcesOf(k).join(' / '));
// looks: every one on the Cosmetics page can be earned today
for (const id of GLOW_IDS) check(`the ${id} glow can be earned`, !GONE.test(GLOWS[id].how), GLOWS[id].how);
for (const C of COMPANIONS) if (!C.nm) check(`the ${C.id} can be earned`, !GONE.test(C.how), C.how);
for (const L of Object.values(SPEC_LOOKS)) check(`${L.name} can be earned`, !GONE.test(L.how), L.how);
for (const T of titlesShown(p)) check(`the title ${T.name} can be earned`, !GONE.test(T.how), T.how);
const at = (level) => mk({ v: 2, cls: 'mage', level, exp: 0 }).player;
for (const l of Object.keys(LEVEL_GLOWS).map(Number)) check(`a hero of ${l} has the ${LEVEL_GLOWS[l]} glow`, at(l).glows.includes(LEVEL_GLOWS[l]) && !at(l - 1).glows.includes(LEVEL_GLOWS[l]));
// what a stall says a look gives is what it gives
const { lookStat, powerText } = await import('../src/sim/shop.js');
for (const o of ODDS) if (o.glow) check(`${o.id} says what it gives`, o.says.includes(powerText(lookStat('glow', o.glow))), `${o.says} / ${powerText(lookStat('glow', o.glow))}`);
// weaving a thread keeps what gear, looks and blessings give (it dropped them until something else was worked out again)
{
  const { geared } = await import('./balance.mjs');
  const L = new World({ seed: 31, mode: 'explore', cls: 'warrior', save: geared('warrior', 150, 6) }), q = L.player;
  L.loadMap('town', 'start'); q.glow = 'evermore'; q.loom = { open: true, sockets: 3, cap: 25 };
  q.threads.push({ id: 901, k: 'sever', r: 3, v: 1 }); L.recalcStats();
  const was = JSON.stringify([L.mods.adPct, L.mods.crit, L.mods.hyperDmg, L.mods.bossDmg, L.mods.ied]);
  go(L, { type: 'loomWeave', id: 901, slot: 'q' }); go(L, { type: 'loomUnweave', id: 901 });
  check('weaving and unweaving leaves a hero as strong as before', JSON.stringify([L.mods.adPct, L.mods.crit, L.mods.hyperDmg, L.mods.bossDmg, L.mods.ied]) === was, was);
}
console.log(`oddments: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
