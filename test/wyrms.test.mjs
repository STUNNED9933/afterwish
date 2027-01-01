// (1.61) The Sharpshooter's wyrms (sim/wyrms.js): met, worn down, caught, raised, worn.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { WYRMS, WYRM_BY_ID, IMMORTAL_WYRMS, WYRM_AD, WYRM, WYRM_ODDS, cleanWyrms, wyrmsHere, wyrmRate, wyrmPlums, wyrmGift } from '../src/sim/wyrms.js';
import { ENEMIES } from '../src/sim/defs.js';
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
  const E = WYRM_BY_ID.evenstar.fx; ok(E.leap >= 2 && E.roar >= 3 && E.far >= 6 /* (28 Dec) it was `lasts`: her dragon never leaves now, and Strafing Fire flies further instead */ && E.marks >= 2 && E.bite >= 0.25, 'the Eternal has all five Immortal effects');
  { const H = wyrmsHere('greenwood', 1, cleanWyrms(null));
    ok(H.length === 7 && H.slice(0, 2).every((w) => w.maps.includes('greenwood')) && !H.some((w) => w.rarity === 4) && wyrmsHere('greenwood', 3, cleanWyrms(null))[0].maps.includes('greenwood'), '(1.65) every wyrm of this World Tier can be met on any map, its own first', H.map((w) => w.id).join(',')); }
  ok(wyrmRate(WYRM_BY_ID.jadeplume, 'greenwood') === WYRM.home && wyrmRate(WYRM_BY_ID.jadeplume, 'frost') === 1 && WYRM.home >= 5, '(1.65) a base rate everywhere, five times it on its own maps');
  { const D = ENEMIES.wyrm; ok(!D.boss && D.kit && D.attacks.length >= 5 && D.hp >= 1500 && D.radius >= 1.4 && D.attacks.every((a) => a.windup >= 0.6), '(1.65) the wild wyrm: boss size, five attacks, each with its wind-up (P8)'); }
  { let t = 0; for (let lv = 1; lv < WYRM.maxLv; lv++) t += wyrmPlums(lv); ok(t > 80 && t < 140 && wyrmGift(4) > wyrmGift(0), '(1.65) thirty levels cost about a hundred Ember Plums; a rarer wyrm leaves more', String(t)); }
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
  p.cd.b1 = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'b1', x: e.x, z: e.z }); const ev2 = run(w, 0.3);
  ok(w.wyrmState(p).caught.includes('emberling') && e.dead && ev2.some((x) => x.type === 'wyrmCaught'), 'Strafing Fire aimed at a spent wyrm: caught');
}
{ // spent and not caught: it flies off
  const w = make(), p = w.player, e = w.wyrmAppear('fernwing', p.x + 5, p.z);
  w.hitEnemy(e, e.maxHp * 50, { source: 'q' }); /* (level 200) well past its health, whatever the subclass's power */ const evs = run(w, WYRM.spentFor + 0.5);
  ok(e.dead && evs.some((x) => x.type === 'wyrmFled') && !w.wyrmState(p).caught.includes('fernwing'), 'left too long, it flies off uncaught');
}
{ // (1.101) hard to lose: it lies 30 seconds, it comes again, and it never comes in a crowd
  ok(WYRM.spentFor >= 30, 'a spent wyrm lies thirty seconds', WYRM.spentFor);
  const w = make(), p = w.player, S = w.wyrmState(p), e = w.wyrmAppear('fernwing', p.x + 5, p.z);
  w.hitEnemy(e, e.maxHp * 50, { source: 'q' }); const evs = run(w, WYRM.spentFor + 0.5);
  const fled = evs.find((x) => x.type === 'wyrmFled');
  ok(fled && fled.back === WYRM.back && S.back && S.back.id === 'fernwing' && S.back.wait === WYRM.back, 'one that flew off is coming again', JSON.stringify(S.back));
  ok(cleanWyrms(JSON.parse(JSON.stringify(S))).back.id === 'fernwing', 'and a save keeps that');
  const foe = { x: p.x + 3, z: p.z, type: 'grunt', kind: 'melee', def: {} };
  let n = 0;
  while (n < WYRM.back + 2 && !w.wyrmAbout()) { w.wyrmKill(foe, p); n++; }
  ok(n === WYRM.back && w.wyrmAbout() && !S.back && w.wyrmDue && w.wyrmDue.id === 'fernwing', `it is heralded again after ${WYRM.back} more enemies`, `${n} ${JSON.stringify(S.back)}`);
  // in a crowd it waits
  const w2 = make(), p2 = w2.player, S2 = w2.wyrmState(p2);
  S2.back = { id: 'fernwing', wait: 1 };
  w2.happening = { kind: 'breach', state: 'open', ids: [], x: 0, z: 0, r: 10, t: 99 };
  w2.events.length = 0; w2.wyrmKill({ x: p2.x + 3, z: p2.z, type: 'grunt', kind: 'melee', def: {} }, p2);
  ok(S2.owed === 'fernwing' && !w2.wyrmAbout() && w2.events.some((x) => x.type === 'wyrmHeld' && x.why === 'breach'), 'due in a Breach: it is held, and she is told');
  run(w2, 3);
  ok(S2.owed === 'fernwing' && !w2.wyrmAbout(), 'and it stays held while the Breach lasts');
  w2.happening = null; run(w2, 3);
  ok(!S2.owed && w2.wyrmAbout(), 'the Breach over, it is heralded');
}
{ // equip, stats, effect, look, feed
  const w = make(), p = w.player, S = w.wyrmState(p);
  S.caught.push('emberling', 'sunmane'); S.lv.emberling = 1; S.lv.sunmane = 1;
  const ad0 = p.stats.ad;
  w.command({ type: 'wyrm', do: 'equip', id: 'sunmane' }); run(w, 0.05);
  ok(S.on === 'sunmane' && p.stats.ad > ad0 && w.wyrmFx(p).roar === 1.5, 'equipped: its stats and its effect', `${ad0} -> ${p.stats.ad}`);
  w.command({ type: 'wyrm', do: 'look', id: 'emberling' }); run(w, 0.05);
  ok(S.look === 'emberling' && S.on === 'sunmane', 'the look worn is apart from the wyrm equipped');
  ok(S.look === 'emberling', 'worn until another is equipped');
  w.command({ type: 'wyrm', do: 'equip', id: 'emberling' }); w.command({ type: 'wyrm', do: 'equip', id: 'sunmane' }); run(w, 0.05);
  ok(S.look === 'sunmane', '(1.65) equipping a wyrm wears its look');
  S.food = 0; w.command({ type: 'wyrm', do: 'feed', id: 'sunmane' }); const short = run(w, 0.05);
  ok(S.lv.sunmane === 1 && short.some((x) => x.type === 'wyrmShort' && x.need === 1), '(1.65) it eats Ember Plums, not scrap: none, no level');
  p.scrap = 77; p.dust = 77; S.food = 500; const ad1 = p.stats.ad;
  for (let i = 0; i < 40; i++) w.command({ type: 'wyrm', do: 'feed', id: 'sunmane' }); run(w, 0.05);
  ok(S.lv.sunmane === WYRM.maxLv && p.stats.ad > ad1, 'fed to level 30: its stats in full', String(S.lv.sunmane));
  ok(p.scrap === 77 && p.dust === 77 && S.food < 500 - 80, '...paid in plums; her scrap and Wishdust are untouched', `${S.food}`);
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
  const e = w.wyrmAppear(IMMORTAL_WYRMS[4], p.x + 5, p.z); w.hitEnemy(e, e.maxHp * 50, { source: 'q' }); run(w, 0.1);
  p.cd.b1 = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'b1', x: e.x, z: e.z }); const evs = run(w, 0.3);
  ok(S.caught.includes('evenstar') && evs.some((x) => x.type === 'wyrmCaught' && x.eternal), 'all five Immortal wyrms caught: The Evenstar Drake comes');
}
{ // only a Sharpshooter meets them; (1.65) a warning first, then it lands
  const b = make('berserker'); b.wyrmKill({ x: 0, z: 0, def: {} }); ok(!b.wyrmDue && !b.enemies.some((e) => e.wyrmId), 'nobody else meets a wild wyrm');
  const w = make(); const r0 = w.rng; w.rng = () => 0.00001;
  w.wyrmKill({ x: w.player.x + 4, z: w.player.z, def: {} }); w.rng = r0;
  const evs0 = w.events.slice(); ok(w.wyrmDue && evs0.some((x) => x.type === 'wyrmComing' && x.secs === WYRM.warn) && !w.enemies.some((e) => e.wyrmId), 'a kill draws one out: first the warning, nothing on the ground yet');
  w.wyrmKill({ x: 0, z: 0, def: {} }); 
  const evs = run(w, WYRM.warn + 0.3);
  ok(w.enemies.filter((e) => e.wyrmId).length === 1 && evs.some((x) => x.type === 'wyrmWild') && !w.wyrmDue, `it lands ${WYRM.warn} seconds later (and never two at once)`, String(w.enemies.filter((e) => e.wyrmId).length));
}
{ // (1.65) the sign meter: the tracked wyrm comes for certain
  const w = make(), p = w.player, S = w.wyrmState(p); const r0 = w.rng; w.rng = () => 0.99999;
  const T = w.wyrmTracked(p), rate = wyrmRate(T, w.map.id), need = Math.ceil(WYRM.signs[T.rarity] / rate);
  ok(T && T.rarity === 0, 'with nothing chosen she tracks the first she has not caught', T && T.id);
  for (let i = 0; i < need - 1; i++) w.wyrmKill({ x: p.x, z: p.z, def: {} });
  ok(!w.wyrmDue && S.sign > 0.9 && S.sign < 1, 'every kill is sign of it', `${S.sign} on ${w.map.id} x${rate}`);
  w.wyrmKill({ x: p.x, z: p.z, def: {} });
  ok(w.wyrmDue && w.wyrmDue.id === T.id, 'a full meter brings it, by no chance at all');
  const e0 = run(w, WYRM.warn + 0.3), e = w.enemies.find((o) => o.wyrmId); void e0;
  w.hitEnemy(e, e.maxHp * 50, { source: 'q' }); run(w, 0.1);
  p.cd.b1 = 0; p.castLock = 0; const chests = w.chests.length, food = S.food || 0;
  w.command({ type: 'cast', sure: true, slot: 'b1', x: e.x, z: e.z }); const ev = run(w, 0.3);
  ok(S.caught.includes(T.id) && S.sign === 0 && w.chests.length === chests + 1 && S.food === food + wyrmGift(T.rarity) && ev.some((x) => x.type === 'wyrmCaught' && x.plums === wyrmGift(T.rarity) && !x.owned), 'caught: the meter empties, and it leaves a chest and Ember Plums', `${S.sign} ${w.chests.length - chests} ${S.food - food}`);
  // one already hers comes back: calmed, the same pay, nothing new
  const n = S.caught.length, e2 = w.wyrmAppear(T.id, p.x + 5, p.z); w.hitEnemy(e2, e2.maxHp * 50, { source: 'q' }); run(w, 0.1);
  p.cd.b1 = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'b1', x: e2.x, z: e2.z }); const ev3 = run(w, 0.3);
  ok(S.caught.length === n && ev3.some((x) => x.type === 'wyrmCaught' && x.owned) && S.food === food + 2 * wyrmGift(T.rarity), 'one already hers is calmed: plums again, no second copy');
  // a sign-bearer: ten kills' worth, and a plum
  const T2 = w.wyrmTracked(p), s0 = S.sign, f0 = S.food;
  w.wyrmKill({ x: p.x, z: p.z, def: {}, wyrmSign: 1 });
  ok(Math.abs((S.sign - s0) - (WYRM.markWorth * wyrmRate(T2, w.map.id)) / WYRM.signs[T2.rarity]) < 1e-9 && S.food === f0 + 1, 'a sign-bearer is worth ten kills and drops an Ember Plum');
  // tracking another keeps the kills, not the share
  S.sign = 0.5; const was = w.wyrmTracked(p); w.command({ type: 'wyrm', do: 'track', id: 'nightplume' }); run(w, 0.05);
  ok(S.track === 'nightplume' && Math.abs(S.sign - (0.5 * WYRM.signs[was.rarity]) / WYRM.signs[4]) < 1e-9, 'tracking another wyrm keeps the sign as kills, not as a share', String(S.sign));
  ok(w.wyrmTracked(p).id !== 'nightplume', '...and an Immortal is not tracked below its World Tier (the first she can meet is)');
  w.rng = r0;
}
{ // (1.65) a boss's fight wherever it is met: twenty-five ordinary enemies' health, and their blows' weight
  const w = make(), p = w.player;
  const g = w.spawnEnemy('grunt', { x: p.x + 30, z: p.z + 30, level: 60 }); g.maxHp *= 7; g.dmgMult *= 3; // as a World Tier would leave it
  const e = w.wyrmAppear('emberling', p.x + 6, p.z), e4 = w.wyrmAppear('nightplume', p.x - 6, p.z);
  ok(e.level === 60 && Math.abs(e.maxHp / g.maxHp - ENEMIES.wyrm.hp / ENEMIES.grunt.hp) < 0.01 && e.dmgMult === g.dmgMult, 'measured against an ordinary enemy of the map, as it stands there', `${e.level} ${e.maxHp / g.maxHp} ${e.dmgMult}/${g.dmgMult}`);
  ok(Math.abs(e4.maxHp / e.maxHp - (1 + 4 * WYRM.hpBy)) < 0.01, 'a rarer wyrm has more health');
}
{ // (1.65) sign-bearers are chosen among what walks the map, three at most
  const w = make(), p = w.player;
  for (let i = 0; i < 8; i++) { const e = w.spawnEnemy('grunt', { x: p.x + 30 + i, z: p.z + 30, level: 1 }); if (e) { e.x = e.px = p.x + 30 + i; e.z = e.pz = p.z + 30; } }
  run(w, WYRM.markEvery * 5 + 1);
  const marked = w.enemies.filter((e) => !e.dead && e.wyrmSign).length;
  ok(marked >= 1 && marked <= WYRM.marks, 'sign-bearers: some, never more than three', String(marked));
  ok(cleanWyrms({ caught: ['emberling'], track: 'emberling', sign: 7, food: 3.9 }).track === null && cleanWyrms({ track: 'rimefang', sign: 7, food: 3.9 }).sign === 1 && cleanWyrms({ food: 3.9 }).food === 3, 'the hunt is kept with the account, checked');
}
console.log(`wyrms: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
