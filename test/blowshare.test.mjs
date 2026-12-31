// (2.113.0) An ordinary blow takes about the same part of a hero's health all the way up from 160: the Deep and Caelum were 2 to 8%, and the first maps of Lacuna 19 to 41%.
import { blowShare, middle } from '../tools/blowshare.mjs';
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };
for (const r of blowShare(160)) { const m = middle(r); t(m >= 0.06 && m <= 0.24, `${r.id} (${r.level}): ${(m * 100).toFixed(0)}% a blow, wanted 6 to 24`); for (const [k, v] of Object.entries(r.by)) t(v <= 0.34, `${r.id}: ${k} takes ${(v * 100).toFixed(0)}% in one blow`); }
console.log(`blowshare: ${ok} passed, ${bad} failed`); if (bad) process.exitCode = 1;
// (2.113.0) what turns up on a map is of that map's level: the Wishthief, the merchant and an event's chest were level 100 on every map of the climb
{
  const { World } = await import('../src/sim/world.js'), { realmHero } = await import('../src/sim/realmhero.js'), { MAPS } = await import('../src/sim/maps.js'); let n = 0, f = 0; const is = (c, m) => { if (c) n++; else { f++; console.log('FAIL', m); } };
  for (const id of ['tidewrack', 'kitewind', 'deep8', 'glade', 'palekeep', 'loosening', 'skyroad']) {
    const L = MAPS[id].level, w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'samurai', level: L }) }); w.loadMap(id); for (let i = 0; i < 5; i++) w.step(1 / 60);
    is(w.enemies.every((e) => e.level >= L - 1), `${id}: everyone on it is of its level: ${w.enemies.filter((e) => e.level < L - 1).map((e) => `${e.type} ${e.level}`).join(', ')}`);
    w.enemies = w.enemies.filter((e) => !e.def.thief); const t = w.spawnThief(); is(!t || t.level >= L, `${id}: the Wishthief is ${t && t.level}`); const m = w.spawnMerchant(); is(!m || m.level >= L, `${id}: the merchant's goods are ${m && m.level}`);
    w.addChestAt(3, 3, 'gilded'); is(w.chests[w.chests.length - 1].level >= L, `${id}: an event's chest is ${w.chests[w.chests.length - 1].level}`); is(new RegExp(`\\b${L}\\b`).test(w.zone().sub) || MAPS[id].deep || /Depth/.test(w.zone().sub), `${id}: its title says its level: ${w.zone().sub}`);
  }
  console.log(`of the map's level: ${n} passed, ${f} failed`); if (f) process.exitCode = 1;
}
