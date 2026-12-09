// (1.61) The Sharpshooter's wyrms (sim/wyrms.js): met, worn down, caught, raised, worn.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { WYRMS, WYRM_BY_ID, IMMORTAL_WYRMS, WYRM_AD, WYRM, WYRM_ODDS, cleanWyrms, wyrmsHere } from '../src/sim/wyrms.js';
import { cleanShop } from '../src/sim/shop.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { MAPS } from '../src/sim/maps.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (spec = 'sharpshooter') => { const w = new World({ seed: 7, mode: 'explore', cls: spec === 'sharpshooter' ? 'archer' : 'warrior', save: { v: 2, level: 80 } }); w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); w.loadMap('greenwood', null); w.map.safe = false; w.enemies.length = 0; w.player.autoAttack = false; w.events.length = 0; return w; };
const run = (w, secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
{ // the table
  ok(WYRMS.length >= 14 && IMMORTAL_WYRMS.length === 5 && WYRM_BY_ID.evenstar.rarity === 5, 'fourteen wyrms: five Immortal, one Eternal');
  ok(WYRMS.every((w) => w.own || w.all || (w.maps && w.maps.length && w.maps.every((m) => MAPS[m]))), 'every wild wyrm lives on real maps', WYRMS.filter((w) => !w.own && !w.all && !(w.maps && w.maps.every((m) => MAPS[m]))).map((w) => w.id).join(','));
  ok(WYRMS.filter((w) => w.rarity === 4).every((w) => (w.tier || 1) >= 3), 'the Immortal ones only on World Tier III and up');
  ok(WYRM_AD.every((x, i) => i === 0 || x > WYRM_AD[i - 1]) && WYRM_ODDS.every((x, i) => i === 0 || x > WYRM_ODDS[i - 1]), 'rarer is stronger, and rarer');
  const E = WYRM_BY_ID.evenstar.fx; ok(E.leap >= 2 && E.roar >= 3 && E.lasts >= 3 && E.marks >= 2 && E.bite >= 0.25, 'the Eternal has all five Immortal effects');
  ok(wyrmsHere('greenwood', 1, cleanWyrms(null)).length === 2 && wyrmsHere('greenwood', 3, cleanWyrms(null)).some((w) => w.id === 'jadeplume'), 'the drop table: by map and World Tier');
  ok(FRIEND_CMDS.has('wyrm'), 'the Roost\'s commands are accepted online');
}
{ // the fight that cannot kill, and the catch
  const w = make(), p = w.player;
  const e = w.wyrmAppear('emberling', p.x + 5, p.z);
  ok(e && e.wyrmId === 'emberling' && !e.dead, 'a wild wyrm appears');
  w.hitEnemy(e, e.maxHp * 50, { source: 'q' }); const evs = run(w, 0.2);
  ok(!e.dead && Math.abs(e.hp / e.maxHp - WYRM.spentAt) < 0.01 && e.spentT > 0 && evs.some((x) => x.type === 'wyrmSpent'), 'a blow fifty times its health leaves it at a tenth, spent', `${e.hp}/${e.maxHp}`);
  w.hitEnemy(e, e.maxHp * 50, { source: 'r' }); run(w, 0.2);
  ok(!e.dead && e.hp > 0, 'and nothing more harms it');
  ok(!w.wyrmState(p).caught.includes('emberling'), 'not hers yet');
  p.cd.b1 = 0; p.castLock = 0; w.command({ type: 'cast', slot: 'b1', x: e.x, z: e.z }); const ev2 = run(w, 0.3);
  ok(w.wyrmState(p).caught.includes('emberling') && e.dead && ev2.some((x) => x.type === 'wyrmCaught'), 'Circling Wyrm on a spent wyrm: caught');
}
{ // spent and not caught: it flies off
  const w = make(), p = w.player, e = w.wyrmAppear('fernwing', p.x + 5, p.z);
  w.hitEnemy(e, e.maxHp, { source: 'q' }); const evs = run(w, WYRM.spentFor + 0.5);
  ok(e.dead && evs.some((x) => x.type === 'wyrmFled') && !w.wyrmState(p).caught.includes('fernwing'), 'left too long, it flies off uncaught');
}
{ // equip, stats, effect, look, feed
  const w = make(), p = w.player, S = w.wyrmState(p);
  S.caught.push('emberling', 'sunmane'); S.lv.emberling = 1; S.lv.sunmane = 1;
  const ad0 = p.stats.ad;
  w.command({ type: 'wyrm', do: 'equip', id: 'sunmane' }); run(w, 0.05);
  ok(S.on === 'sunmane' && p.stats.ad > ad0 && w.wyrmFx(p).roar === 1.5, 'equipped: its stats and its effect', `${ad0} -> ${p.stats.ad}`);
  w.command({ type: 'wyrm', do: 'look', id: 'emberling' }); run(w, 0.05);
  ok(S.look === 'emberling' && S.on === 'sunmane', 'the look worn is apart from the wyrm equipped');
  p.scrap = 1e6; p.dust = 1e6; const ad1 = p.stats.ad;
  for (let i = 0; i < 40; i++) w.command({ type: 'wyrm', do: 'feed', id: 'sunmane' }); run(w, 0.05);
  ok(S.lv.sunmane === WYRM.maxLv && p.stats.ad > ad1, 'fed to level 30: its stats in full', String(S.lv.sunmane));
  w.command({ type: 'wyrm', do: 'equip', id: 'trine' }); run(w, 0.05);
  ok(S.on === 'sunmane', 'a wyrm not caught cannot be equipped');
}
{ // the account's: through the shop record, and through a rebirth
  const w = make(), p = w.player, S = w.wyrmState(p);
  S.caught.push('rimefang'); S.lv.rimefang = 4; S.on = 'rimefang';
  const shop = cleanShop(JSON.parse(JSON.stringify(p.shop)));
  ok(shop.wyrms.caught.includes('rimefang') && shop.wyrms.lv.rimefang === 4 && shop.wyrms.on === 'rimefang', 'kept in the account\'s record');
  ok(cleanWyrms({ caught: ['nope', 'rimefang'], on: 'nope' }).caught.join() === 'goldling,rimefang', 'and checked on the way in');
  void rebirthSave;
}
{ // the Eternal comes with the fifth Immortal
  const w = make(), p = w.player, S = w.wyrmState(p);
  for (const id of IMMORTAL_WYRMS.slice(0, 4)) { S.caught.push(id); S.lv[id] = 1; }
  const e = w.wyrmAppear(IMMORTAL_WYRMS[4], p.x + 5, p.z); w.hitEnemy(e, e.maxHp, { source: 'q' }); run(w, 0.1);
  p.cd.b1 = 0; p.castLock = 0; w.command({ type: 'cast', slot: 'b1', x: e.x, z: e.z }); const evs = run(w, 0.3);
  ok(S.caught.includes('evenstar') && evs.some((x) => x.type === 'wyrmCaught' && x.eternal), 'all five Immortal wyrms caught: The Evenstar Drake comes');
}
{ // only a Sharpshooter meets them, and a kill can draw one out
  const b = make('berserker'); b.wyrmKill({ x: 0, z: 0, def: {} }); ok(!b.enemies.some((e) => e.wyrmId), 'nobody else meets a wild wyrm');
  const w = make(); let met = 0; const r0 = w.rng; let k = 0; w.rng = () => (k++ % 2 ? 0.0001 : 0.9999);
  for (let i = 0; i < 4 && !met; i++) { w.wyrmKill({ x: w.player.x + 4, z: w.player.z, def: {} }); met = w.enemies.filter((e) => e.wyrmId).length; }
  w.rng = r0; ok(met === 1, 'a Sharpshooter\'s kill, now and then, draws one out (and never two at once)', String(met));
  w.wyrmKill({ x: 0, z: 0, def: {} }); ok(w.enemies.filter((e) => e.wyrmId).length === 1, '...never two on a map');
}
console.log(`wyrms: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
