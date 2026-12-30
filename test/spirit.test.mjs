// (2.21.0) The Spirit Realm (sim/spirit.js): the Sleeping Blade's five timed halls.
//   node test/spirit.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { MISC } from '../src/sim/items.js';
import { QUESTS } from '../src/sim/story.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { SPIRIT, SPIRIT_LV, SPIRIT_TOUGH, SPIRIT_ROOMS, cleanSpirit, spiritGrade, spiritPay, spiritFoes, spiritOpen, spiritFit, spiritLevel } from '../src/sim/spirit.js';
import { realmHero } from '../src/sim/realmhero.js';

let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL', name, extra); } };
const hero = (level, cls = 'warrior', spec = 'berserker', seed = 3) => { const w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, spec: level >= 30 ? spec : null, level, gear: 'typical', story: true, seed }) }); w.step(CONFIG.TICK); w.events = []; return w; };
const step = (w, secs, each = null) => { const got = []; for (let i = 0; i < secs * 60; i++) { if (each) each(i); w.step(CONFIG.TICK); for (const e of w.events) got.push(e); w.events = []; } return got; };
const slay = (w) => { for (const e of w.enemies) if (e.realm && !e.dead) w.killEnemy(e, w.player); };

// --- the record
{
  const c = cleanSpirit(null);
  ok(c.top === 0 && c.open === 1 && c.runs === 0 && Object.keys(c.best).length === 0, 'a hero with no record (every old save): nothing cleared, the first depth open');
  const d = cleanSpirit({ v: 2, top: 99, open: -4, day: 'x', runs: 2.7, best: { 3: 120.44, 0: 5, 21: 9, 4: 9999, x: 1, 2.5: 40 }, extra: 1 });
  ok(d.top === SPIRIT.maxTier && d.open === 1 && d.day === 0 && d.runs === 2 && d.best[3] === 120.4 && Object.keys(d.best).length === 1 && d.extra === undefined, 'a record is cleaned: bounds, whole numbers, only real times');
  ok(spiritGrade(SPIRIT.time * 0.5) === 'S' && spiritGrade(SPIRIT.time * 0.51) === 'A' && spiritGrade(SPIRIT.time * 0.8) === 'B' && spiritGrade(SPIRIT.time) === 'C', 'the grade is the share of the clock used');
  ok(spiritPay(1, 'S').sand > spiritPay(1, 'C').sand && spiritPay(8, 'B').sand > spiritPay(2, 'B').sand && spiritPay(3, 'S').starfire === 0 && spiritPay(8, 'A').starfire >= 2 && spiritPay(5, 'C').chest === 'wooden' && spiritPay(5, 'B').chest === 'gilded', 'a faster clear and a deeper one pay more; Starfire from depth 4');
  ok(MISC.sand && MISC.starfire && MISC.ward, 'what it pays exists');
  ok(SPIRIT_ROOMS.length === SPIRIT.rooms && SPIRIT_ROOMS.every((r) => r.name && r.line), 'five halls, each named');
  ok(FRIEND_CMDS.has('spirit'), 'the blade can be drawn online');
  for (const lv of [30, 60, 100, 150, 200, 260]) { const f = spiritFoes(lv); ok(f.types.length >= 2 && f.level <= lv && MAPS[f.id] && !MAPS[f.id].lacuna && !MAPS[f.id].caelum, `enemies for a hero of level ${lv}: a field at or below it`); }
}

// --- (2.56.0) a depth is as strong as it is, whoever comes
{
  const at = (level) => { const w = hero(level); w.player.spirit = { ...cleanSpirit(null), open: 20 }; w.command({ type: 'spirit', do: 'enter', tier: 3 }); w.step(CONFIG.TICK); return w.enemies.filter((e) => e.realm).map((e) => `${e.type}:${e.level}:${e.maxHp}`).sort().join(); };
  const a = at(50), b = at(120), c = at(200);
  ok(a.length > 50 && a === b && b === c, 'depth 3 has the same enemies for a hero of level 50, 120 and 200');
  ok(SPIRIT_LV.length === SPIRIT.maxTier && SPIRIT_TOUGH.length === SPIRIT.maxTier && SPIRIT_LV.every((l, i) => !i || l > SPIRIT_LV[i - 1]) && SPIRIT_LV[19] === 200, 'twenty depths, each of a higher level than the last');
  ok(spiritOpen(cleanSpirit(null), 30) === 1 && spiritOpen(cleanSpirit(null), 95) === 8 && spiritOpen(cleanSpirit(null), 200) === 20 && spiritOpen({ open: 7 }, 30) === 7, 'open: what the level makes worth trying, or what was cleared');
  ok(spiritFit(1, 60) === 'easy' && spiritFit(4, 60) === 'even' && spiritFit(5, 60) === 'party' && spiritFit(20, 200) === 'party', 'and the window says how each one stands to the hero');
  ok(spiritPay(6, 'A', 3).sand > spiritPay(6, 'A', 1).sand, 'a party is paid more, each');
  const old = cleanSpirit({ top: 9, open: 11, day: 5, runs: 2, clears: 40, best: { 9: 120 } }), again = cleanSpirit(JSON.parse(JSON.stringify(old)));
  ok(old.top === 0 && old.open === 1 && old.clears === 40 && old.was.top === 9 && old.was.best[9] === 120 && again.was.top === 9 && again.v === 2, "an old record (at the hero's own level) is kept beside the new one, and stays through saves");
}

// --- who may draw it, and where
{
  const low = hero(20);
  low.command({ type: 'spirit', do: 'enter', tier: 1 }); low.step(CONFIG.TICK);
  ok(!low.delve && /level 30/.test(low.spiritWhy() || ''), 'below level 30 the blade sleeps, and says so');
  const w = hero(60);
  ok(w.spiritWhy() === null, 'from level 30, in town: it can be drawn');
  w.command({ type: 'spirit', do: 'enter', tier: 9 }); w.step(CONFIG.TICK);
  ok(w.delve && w.delve.realm && w.delve.tier === 4 && w.delve.lvl === 60 && w.map.id === 'delve' && w.map.realm, 'a depth not opened yet: the deepest open one instead (2.56.0: at level 60 the fourth, whose level is 60)');
  ok(w.delve.from === 'town' && w.map.portals[0].to === 'town', 'the way out leads back to where it was drawn');
  ok(w.spiritWhy() !== null, 'not from inside the realm');
  ok(w.player.bossLives === SPIRIT.lives, 'three lives for the run');
}

// --- a run: five halls, the clock, the pay
{
  const w = hero(60), p = w.player;
  const sand0 = p.misc.sand || 0, ward0 = p.misc.ward || 0;
  w.command({ type: 'spirit', do: 'enter', tier: 1 }); w.step(CONFIG.TICK);
  const first = w.enemies.filter((e) => e.realm && !e.dead);
  ok(first.length >= 10 && first.every((e) => e.aggro && !e.def.boss), 'the first hall: a pack, all awake');
  let evs = [], halls = 1, sawKeepers = false, sawHeart = false, kills0 = '';
  for (let i = 0; i < 5; i++) {
    if (w.delve.room === 3) sawKeepers = w.enemies.filter((e) => e.realm && e.elite && e.elite.length).length === 3;
    if (w.delve.room === 4) sawHeart = w.enemies.filter((e) => e.realm && !e.dead).length === 1 && w.enemies.some((e) => e.realmBoss && e.def.boss);
    if (w.delve.room === 4) { const hb = w.enemies.find((e) => e.realmBoss); kills0 = JSON.stringify(p.bossKills || {}); p.bossFight = { id: hb.id, type: hb.type, at: w.time - 20, by: {}, dealt: 5, heavy: 0, hits: 3, downs: 0, parries: 0, breaks: 0 }; } // (a fight under way, as if struck)
    slay(w);
    evs = evs.concat(step(w, SPIRIT.wait + 0.5));
    if (w.delve && w.delve.state !== 'done') halls = w.delve.room + 1;
  }
  const end = evs.find((e) => e.type === 'spiritEnd');
  ok(evs.filter((e) => e.type === 'spiritClear').length === 4 && evs.filter((e) => e.type === 'spiritRoom').length === 5, 'five halls, one after another', evs.filter((e) => e.type === 'spiritClear').length + ' ' + evs.filter((e) => e.type === 'spiritRoom').length);
  ok(sawKeepers, "the fourth hall: three keepers (elites) among the pack");
  ok(sawHeart, 'the fifth: one boss');
  ok(end && end.won && end.grade === 'S' && end.first && end.best && end.full && end.tier === 1, 'the heart falls: the run is won, graded, the first at that depth');
  ok(Object.keys(p.bossBest || {}).length === 0 && !p.bounty && !p.bossFight && JSON.stringify(p.bossKills || {}) === kills0, "the heart's fall is no kill of that boss on the hero's record, no best time against it, and no Boss Bounty", JSON.stringify(p.bossBest) + ' ' + JSON.stringify(p.bossKills));
  ok((p.misc.sand || 0) >= sand0 + end.sand && end.sand === spiritPay(1, 'S').sand && (p.misc.ward || 0) >= ward0 + 1 && end.ward === 1, 'it pays Recasting Sand, and an Anvil Ward the first time');
  ok(p.spirit.top === 1 && p.spirit.open === 1 + SPIRIT.opens.S && p.spirit.best[1] === end.secs && p.spirit.runs === 1, 'kept on the hero: the depth, the time, three more depths open for an S');
  ok(p.arriveT > 0, 'a hero who has just won is safe for a moment (nothing still in the air fells them)');
  ok(w.chests.length === 1 && w.chests[0].x === 0 && w.chests[0].z === 3 && w.chests[0].tier === 'gilded', 'one gilded chest stands where the heart fell (the halls have none of their own)', w.chests.length);
  const save = JSON.parse(JSON.stringify(w.toSave()));
  ok(save.spirit && save.spirit.top === 1 && save.spirit.best[1] === end.secs, 'and in the save');
  const again = new World({ seed: 4, mode: 'explore', cls: 'warrior', save });
  ok(again.player.spirit.top === 1 && again.player.spirit.open === 4, 'a save loads with it');
  // out through the tear, and in again at the new depth
  w.loadMap('town', 'delve');
  ok(!w.delve, 'back in town the run is over');
  w.events = [];
  w.command({ type: 'spirit', do: 'enter', tier: 4 }); w.step(CONFIG.TICK);
  ok(w.delve && w.delve.tier === 4, 'the opened depth can be entered');
  const deep = w.enemies.find((e) => e.realm);
  const w1 = hero(60); w1.command({ type: 'spirit', do: 'enter', tier: 1 }); w1.step(CONFIG.TICK);
  const shallow = w1.enemies.find((e) => e.realm && e.type === deep.type) || w1.enemies.find((e) => e.realm);
  ok(deep.maxHp > shallow.maxHp * 3 && deep.dmgMult > shallow.dmgMult * 1.3, 'three depths down: over three times the health, and a harder bite');
}

// --- the day's clears thin the pay; a second clear is not a first
{
  const w = hero(60), p = w.player;
  const clear = () => { w.command({ type: 'spirit', do: 'enter', tier: 1 }); w.step(CONFIG.TICK); let evs = []; for (let i = 0; i < 5; i++) { slay(w); evs = evs.concat(step(w, SPIRIT.wait + 0.5)); } w.loadMap('town', 'delve'); return evs.find((e) => e.type === 'spiritEnd'); };
  const a = clear(), b = clear(), c = clear(), d = clear();
  ok(a.first && !b.first && b.ward === 0, 'the Anvil Ward only the first time a depth falls');
  ok(a.full && b.full && c.full && !d.full && d.sand < c.sand && d.sand >= 1, 'three clears a day at full pay; after that a third');
  p.spirit.day -= 1;
  const e = clear();
  ok(e.full && p.spirit.runs === 1, 'a new day: full pay again');
}

// --- the clock: five minutes, then the blade sleeps
{
  const w = hero(60);
  w.command({ type: 'spirit', do: 'enter', tier: 1 }); w.step(CONFIG.TICK);
  for (const e of w.enemies) { e.aggro = false; e.x = e.px = 18; e.dmgMult = 0; }
  w.delve.clock = SPIRIT.time - 1;
  const evs = step(w, 2, () => { w.player.hp = w.player.stats.maxHp; });
  const end = evs.find((e) => e.type === 'spiritEnd');
  ok(end && !end.won && w.delve.state === 'done' && !w.enemies.some((e) => e.realm && !e.dead), 'out of time: the run is lost, and the hall goes quiet');
  ok((w.player.spirit.top || 0) === 0 && (w.player.spirit.runs || 0) === 0, 'nothing kept, and it did not count as a clear');
}

// --- leaving early loses the run; a quest counts a clear
{
  const w = hero(60);
  w.command({ type: 'spirit', do: 'enter', tier: 1 }); w.step(CONFIG.TICK); w.events = [];
  w.loadMap('town', 'delve');
  ok(w.events.some((e) => e.type === 'spiritEnd' && !e.won && e.left), 'out through the tear before the end: the run is lost');
  ok(QUESTS.sleepingblade && QUESTS.sleepingblade.goal.spirit === 1 && QUESTS.sleepingblade.level === SPIRIT.minLevel, 'the quest that teaches it asks for one clear, at level 30');
}

// --- a fall costs a life, not the run
{
  const w = hero(60), p = w.player;
  w.command({ type: 'spirit', do: 'enter', tier: 1 }); w.step(CONFIG.TICK);
  for (const e of w.enemies) { e.aggro = false; e.dmgMult = 0; }
  w.takeDamage(p.stats.maxHp * 50, w.enemies[0], false);
  ok(p.dead && p.bossLives === SPIRIT.lives - 1, 'a fall in the realm: one life gone');
  step(w, 4.5);
  ok(!p.dead && w.delve && w.map.id === 'delve', 'and up again in the hall a moment later');
}

// --- on the server world: a party goes in together, in a copy of its own, and each is paid
{
  const { ServerWorld } = await import('../src/net/shards.js');
  const { NET_VERSION } = await import('../src/net/sync.js');
  const { geared } = await import('./balance.mjs');
  const inbox = new Map();
  const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', name: 'Test World', seed: 7 });
  const conn = (name) => { const c = { name }; inbox.set(c, []); return c; };
  const last = (c, t) => [...inbox.get(c)].reverse().find((m) => m.t === t);
  const run = (n) => { for (let i = 0; i < n; i++) sw.tick(); };
  const hello = (name, cls, spec) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: geared(cls, 60, 4), gold: 100, tickets: 0 }); // (a Test Realm hero stays offline: the server takes an ordinary save)
  const a = conn('a'), b = conn('b'), c = conn('c');
  sw.message(a, hello('Ann', 'warrior', 'berserker')); sw.message(b, hello('Bo', 'mage', 'pyromancer')); sw.message(c, hello('Cal', 'archer', 'windrunner'));
  run(3);
  const A = last(a, 'welcome').pid, B = last(b, 'welcome').pid, C = last(c, 'welcome').pid;
  const where = (pid) => sw.players.get(pid).copy;
  const hero = (pid) => { const w = where(pid).world, h = w.heroByPid(pid); return h === w.cur ? w.player : h.player; };
  sw.message(a, { t: 'cmd', cmd: { type: 'partyInvite', pid: B } }); run(2);
  sw.message(b, { t: 'cmd', cmd: { type: 'partyAccept', pid: A } }); run(2);
  sw.message(a, { t: 'cmd', cmd: { type: 'spirit', do: 'enter', tier: 1 } }); run(6);
  const W = where(A).world;
  ok(W.map.id === 'delve' && W.delve && W.delve.realm && where(B) === where(A) && W.heroes.length === 2, 'online: the blade takes the leader and the party member beside them', `${where(A).key} / ${where(B).key}`);
  ok(where(C).key !== where(A).key && where(C).world.map.id === 'town', '...and nobody else');
  ok(/^delve:/.test(where(A).key), 'the run is a copy of its own');
  const snap = last(b, 'snap');
  ok(snap && snap.delve && snap.delve.realm && snap.delve.limit === SPIRIT.time && snap.delve.from === 'town', 'the party member is told of the run and its clock');
  const sand0 = [hero(A).misc.sand || 0, hero(B).misc.sand || 0];
  for (let i = 0; i < 5; i++) { for (const e of W.enemies) if (e.realm && !e.dead) W.as(W.heroByPid(A), () => W.killEnemy(e, W.player)); run(Math.round((SPIRIT.wait + 0.5) * 60)); }
  ok(W.delve && W.delve.state === 'done' && hero(A).spirit.top === 1 && hero(B).spirit.top === 1, 'the run is won for both');
  ok((hero(A).misc.sand || 0) > sand0[0] && (hero(B).misc.sand || 0) > sand0[1], 'and both are paid');
  ok(hero(A).spirit.runs === 1 && hero(B).spirit.runs === 1, "each hero's own count for the day");
}

// --- (2.103.1) by the way out: a hall ended there, and the moment before the next one, do not end the run. Standing there on purpose still does
{
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'bulwark', level: 60, gear: 'typical', story: 'done', seed: 4 }) }), p = w.player; w.step(1 / 60);
  p.spirit = { ...cleanSpirit(null), open: 3 }; w.enterSpirit(1); const G = w.map.portals[0]; ok(!!G && !!w.delve, 'a hall has a way out');
  const stand = (secs, hit) => { for (let i = 0; i < secs * 60 && w.delve; i++) { p.x = p.px = G.x; p.z = p.pz = G.z; p.hp = p.stats.maxHp; if (hit) p.combatAt = w.time; w.step(1 / 60); w.events.length = 0; } };
  w.portalArmed = true; stand(4, true); ok(!!w.delve, 'fighting by the way out does not end the run');
  for (const e of w.enemies) if (e.realm && !e.dead) w.killEnemy(e, p); p.combatAt = -99; w.portalArmed = true; stand(1.8, false); ok(!!w.delve, 'nor does waiting there for the next hall');
  for (let i = 0; i < 120 && w.delve; i++) { p.x = p.px = 0; p.z = p.pz = 0; p.hp = p.stats.maxHp; w.step(1 / 60); } ok(w.delve && w.delve.room === 1, 'the next hall comes');
  for (const e of w.enemies) e.aggro = false; w.enemies.length = 1; const G2 = w.map.portals[0]; for (let i = 0; i < 60 * 8 && w.delve; i++) { p.x = p.px = G2.x; p.z = p.pz = G2.z; p.combatAt = -99; w.enemies[0].x = 14; w.enemies[0].z = 14; w.step(1 / 60); } ok(!w.delve, 'and standing there on purpose is still the way out');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
