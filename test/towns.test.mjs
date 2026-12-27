// (1.92) A town for every region: sim/maps.js TOWNS, sim/regions.js townOf, the towns' people and quests (sim/story.js),
// and the Waygate and waystones reaching towns only (World.wayReaches).
//   node test/towns.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { MAPS, buildMap, TOWN_IDS, isTown } from '../src/sim/maps.js';
import { REGIONS, REGION_IDS as ALL_REGION_IDS, REGION_TOWN, townOf, regionOf, mapKind, regionBand } from '../src/sim/regions.js';
import { QUESTS, NPCS, SIGNS } from '../src/sim/story.js';
import { ENEMIES } from '../src/sim/defs.js';
import { TOWN_LAYOUT } from '../src/sim/townprops.js';
import { World } from '../src/sim/world.js';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { CONFIG } from '../src/config.js';
import { guideTo } from '../src/ui/guide.js';
import { geared } from './balance.mjs';
import './helpers/jobs.mjs';
// (level 200) these are the mountain road's seven; the Far Lands have their own test (farlands.test.mjs)
const REGION_IDS = ALL_REGION_IDS.filter((r) => !REGIONS[r].far);
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
const towns = TOWN_IDS.filter((id) => id !== 'town' && !MAPS[id].far); // (level 200) the Far Lands' towns: farlands.test.mjs

ok(CONFIG.WAY_TOWNS === false && towns.length === 6 && TOWN_IDS[0] === 'town', 'Haven, and a town for each of the six regions after the Greenwood', towns.join());
ok(REGION_IDS.every((r) => MAPS[REGION_TOWN[r]] && MAPS[REGION_TOWN[r]].safe) && REGION_TOWN.greenwood === 'town' && new Set(REGION_IDS.map((r) => REGION_TOWN[r])).size === 7, 'every region has a town of its own', JSON.stringify(REGION_TOWN));
ok(towns.every((id) => { const m = MAPS[id]; return m.theme === 'town' && m.safe && m.town === regionOf(id) && mapKind(id) === 'town' && m.look && m.song && m.blurb && isTown(id); }), 'each is a safe town in its region, on its region\'s land, with its region\'s song');
ok(townOf('smoulder') === 'charwick' && townOf('longnight') === 'hearthstead' && townOf('asterfell') === 'saltgate' && townOf('sickroom') === 'lanternrest' && townOf('wilds') === 'windbreak' && townOf('cradle') === 'lastlight' && townOf('fen') === 'town' && townOf('deep6') === 'town', 'every map of the road knows its region\'s town');
// the ways in
ok(towns.every((id) => MAPS[id].portals.length === 2 && MAPS[id].portals.every((g) => regionOf(g.to) === MAPS[id].town && !MAPS[g.to].danger && !MAPS[g.to].bossOnly)), 'a town stands between two of its own region\'s maps (never a danger map or a boss\'s room)');
ok(towns.every((id) => MAPS[id].portals.every((g) => { const back = MAPS[g.to].portals.find((b) => b.to === id); return back && Math.abs(Math.atan2(Math.sin(g.angle - back.angle - Math.PI), Math.cos(g.angle - back.angle - Math.PI))) < 0.01; })), 'every way into a town has a way back, straight across');
{
  let tight = [];
  for (const id of Object.keys(MAPS)) {
    const a = (MAPS[id].portals || []).filter((g) => !g.door).map((g) => ((g.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).sort((x, y) => x - y);
    for (let i = 0; i < a.length && a.length > 1; i++) { const d = (a[(i + 1) % a.length] - a[i] + Math.PI * 2) % (Math.PI * 2); if (d < 0.55) tight.push(`${id} ${d.toFixed(2)}`); }
  }
  ok(tight.length === 0, 'no two ways out of a map stand closer than half a radian', tight.join(', '));
}
// built
for (const id of towns) {
  const m = buildMap(id);
  const npcs = m.obstacles.filter((o) => o.kind === 'npc'), signs = m.obstacles.filter((o) => o.kind === 'sign'), houses = m.obstacles.filter((o) => o.kind === 'house');
  ok(m.waygate && npcs.length === 5 /* (2.77.2) and the storage keeper */ && npcs.filter((o) => NPCS[o.id] && NPCS[o.id].provisioner).length === 1 && signs.length === 2 && houses.length >= 5 && TOWN_LAYOUT[id] && TOWN_LAYOUT[id].set.length >= houses.length, `${MAPS[id].name}: a Waygate, four people and (1.94) a provisioner, two glimmers, its own buildings`, `${npcs.length} ${signs.length} ${houses.length}`);
  const clear = (o) => m.obstacles.every((x) => x === o || x.kind === 'npc' || x.kind === 'sign' ? true : Math.hypot(x.x - o.x, x.z - o.z) > (x.r || 1) + 0.4);
  ok(npcs.every(clear) && signs.every(clear) && npcs.every((o) => Math.hypot(o.x - m.waygate.x, o.z - m.waygate.z) > m.waygate.r + 1), `${MAPS[id].name}: nobody stands in a house, a prop or the Waygate`);
  const qs = Object.entries(QUESTS).filter(([, q]) => NPCS[q.giver] && NPCS[q.giver].map === id && !q.third); // (1.98) not the Third Job's trial, which Hush sets in Lanternrest
  const band = regionBand(MAPS[id].town);
  ok(qs.length === 4 && new Set(qs.map(([, q]) => q.giver)).size === 3, `${MAPS[id].name}: four quests: one from each of its people, and a second on the side map`, qs.map(([k]) => k).join());
  {
    // (1.92) the side map's own job: from whoever sent you to look at it, after that, a kill quest there, in the second half of the region's levels
    const look = qs.find(([, q]) => q.goal.reach && MAPS[q.goal.reach].side), job = look && qs.find(([, q]) => q.after === look[0]);
    ok(look && job && job[1].giver === look[1].giver && job[1].goal.kill && job[1].goal.map === look[1].goal.reach && job[1].twist && job[1].level > look[1].level && job[1].level % 10 >= 6, `${MAPS[id].name}: its side map has a job of its own, after the look at it, late in the region's levels`, job && `${job[0]} ${job[1].level}`);
  }
  ok(qs.every(([, q]) => { const g = q.goal; const map = g.map || g.reach; return MAPS[map] && regionOf(map) === MAPS[id].town && (!g.enemy || (ENEMIES[g.enemy] && MAPS[map].roster[g.enemy] > 0)) && q.offer.length > 120 && q.done.length > 60; }), `${MAPS[id].name}: each is about its own region, asks for enemies that live there, and is told in full`);
  const far = qs.filter(([, q]) => q.goal.reach && MAPS[q.goal.reach].danger), near = qs.filter(([, q]) => !(q.goal.reach && MAPS[q.goal.reach].danger));
  ok(near.every(([, q]) => q.level >= band[0] && q.level <= band[1]) && far.every(([, q]) => q.level >= MAPS[q.goal.reach].level - 2 && /stronger|harder/.test(q.offer)), `${MAPS[id].name}: its quests are at its region's levels; the one to its danger map is for later, and says so`);
}
ok(towns.filter((id) => Object.values(QUESTS).some((q) => NPCS[q.giver] && NPCS[q.giver].map === id && q.goal.reach && MAPS[q.goal.reach].danger)).length === 5, 'five towns send you, one day, to their region\'s danger map (the Starfall has none)');
ok(Object.values(SIGNS).filter((sg) => towns.includes(sg.map)).length === 12, 'twelve glimmers in the towns');

// the Waygate and the waystones: (1.92) towns only; (15 Dec) any map walked into again, as Ko Ko asked. The towns-only
// rule is still there (CONFIG.WAY_TOWNS), checked here as it was
CONFIG.WAY_TOWNS = true;
{
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 45, 3), { visited: ['town', 'greenwood', 'fen', 'ridge', 'keep', 'frost'] }) });
  const p = w.player;
  w.loadMap('town', 'greenwood'); step(w);
  w.events.length = 0;
  w.command({ type: 'travel', to: 'frost' }); step(w);
  const ev = w.events.find((e) => e.type === 'wayTowns');
  ok(w.map.id === 'town' && ev && ev.town === 'Hearthstead' && ev.known === false, 'the Waygate no longer takes you to a field you have walked: it says so, and names its region\'s town');
  ok(!w.wayReaches('frost') && w.wayReaches('town') && w.wayReaches('charwick') && w.wayReaches('frost', true), 'it reaches towns (and, sent by the server, a party member anywhere)');
  w.command({ type: 'travel', to: 'charwick' }); step(w);
  ok(w.map.id === 'charwick', '(2.5.1) a town not yet walked into opens to the Waygate at its region\'s level (Charwick at 20)');
  w.loadMap('town', 'greenwood'); step(w);
  p.level = 30; w.command({ type: 'travel', to: 'lastlight' }); step(w);
  ok(w.map.id === 'town', '...and not below it (Last Light at 80)');
  p.level = 45;
  w.loadMap('ridge', 'fen'); step(w);
  const gate = w.map.portals.find((g) => g.to === 'charwick');
  p.x = p.px = gate.x * 0.8; p.z = p.pz = gate.z * 0.8; step(w, 30);
  p.x = p.px = gate.x; p.z = p.pz = gate.z;
  for (let i = 0; i < 400 && w.map.id !== 'charwick'; i++) step(w);
  ok(w.map.id === 'charwick' && p.visited.includes('charwick') && w.inTown(p), 'walk through its portal on the Ridge and you are in Charwick, safe');
  w.loadMap('frost', 'keep'); step(w);
  w.command({ type: 'travel', to: 'charwick' }); step(w);
  ok(w.map.id === 'charwick', 'now a waystone (or any Waygate) takes you there');
  w.command({ type: 'travel', to: 'town' }); step(w);
  ok(w.map.id === 'town', 'and home to Haven, as always');
  // the guide leads by towns
  w.loadMap('town', 'greenwood'); step(w, 5);
  const t = guideTo(w, [{ map: 'keep' }]);
  ok(t && t.gate === 'charwick', 'the trail to the Keep from Haven: the Waygate to Charwick, then on foot', JSON.stringify(t));
  // knocked out: the region's town
  w.loadMap('keep', 'ridge'); step(w);
  w.hitPlayer(1e12, { parryable: false });
  for (let i = 0; i < 60 * (CONFIG.EXPLORE_RESPAWN_DELAY + 2) && p.dead; i++) step(w);
  ok(!p.dead && w.map.id === 'charwick' && p.hp === p.stats.maxHp, 'knocked out in the Marches, a hero wakes in Charwick', w.map.id);
  w.loadMap('fen', 'greenwood'); step(w);
  w.hitPlayer(1e12, { parryable: false });
  for (let i = 0; i < 60 * (CONFIG.EXPLORE_RESPAWN_DELAY + 2) && p.dead; i++) step(w);
  ok(!p.dead && w.map.id === 'town', '...and in the Greenwood, in Haven');
}
CONFIG.WAY_TOWNS = false;
{
  // (15 Dec) teleporting to a field: any map walked into before is reached; one never walked into is not
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 45, 3), { visited: ['town', 'greenwood', 'fen', 'ridge', 'keep', 'frost'] }) });
  w.loadMap('town', 'greenwood'); step(w);
  w.command({ type: 'travel', to: 'frost' }); step(w, 5);
  ok(w.map.id === 'frost', '(15 Dec) the Waygate takes you to a field you have walked into', w.map.id);
  w.loadMap('town', 'greenwood'); step(w);
  w.command({ type: 'travel', to: 'dunes' }); step(w, 5);
  ok(w.map.id === 'town', '...but not to one you have never been to');
}

// a town's quest, start to finish
{
  const w = new World({ seed: 6, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 26, 3), { visited: ['town', 'greenwood', 'fen', 'ridge', 'charwick'] }) });
  const p = w.player;
  w.loadMap('charwick', 'ridge'); step(w);
  ok(w.npcHere('cw_marta') && w.questOpen('cw_kilns') && w.questOpen('cw_hollow') && !w.questOpen('cw_smoulder'), 'in Charwick at level 26: the kiln-keeper\'s job and the carter\'s; the wall-man\'s waits for a much stronger hero');
  w.command({ type: 'acceptQuest', id: 'cw_hollow' }); step(w);
  w.loadMap('cinderhollow', 'ridge'); step(w, 3);
  ok(w.questState('cw_hollow') === 'ready', 'The Back Way: walk into Cinder Hollow and it is done');
  const g0 = p.gold;
  w.loadMap('charwick', 'ridge'); step(w);
  w.command({ type: 'claimQuest', id: 'cw_hollow' }); step(w);
  ok(w.questState('cw_hollow') === 'done' && p.gold > g0, 'handed in to the carter, for his share');
}

// the server: every town is a place everyone shares
{
  const box = new Map();
  const sv = new ServerWorld({ send: (c, m) => box.get(c).push(m), close: () => {}, passcode: 'stun', seed: 21 });
  const join = (name) => { const c = { name }; box.set(c, []); sv.message(c, { t: 'hello', v: NET_VERSION, pass: 'stun', name, cls: 'warrior', gold: 10, tickets: 1, save: Object.assign(geared('warrior', 30, 3), { visited: ['town', 'greenwood', 'fen', 'ridge', 'charwick'] }) }); const pid = box.get(c).find((m) => m.t === 'welcome').pid; return { c, pid }; };
  const a = join('Ann'), b = join('Ben');
  for (let i = 0; i < 5; i++) sv.tick();
  for (const x of [a, b]) sv.message(x.c, { t: 'cmd', cmd: { type: 'travel', to: 'charwick' } });
  for (let i = 0; i < 10; i++) sv.tick();
  const ca = sv.players.get(a.pid).copy, cb = sv.players.get(b.pid).copy;
  ok(ca === cb && ca.world.map.id === 'charwick', 'two strangers who travel to Charwick stand in the same Charwick', ca.key);
  sv.message(a.c, { t: 'cmd', cmd: { type: 'travel', to: 'starwell', friend: true } }); // (15 Dec: a map never walked into, now any walked into is reached)
  for (let i = 0; i < 10; i++) sv.tick();
  ok(sv.players.get(a.pid).copy.world.map.id === 'charwick', 'a player cannot say "friend" to the Waygate and be sent to a field');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
