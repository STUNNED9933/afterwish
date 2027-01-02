// (level 200) The Far Lands: eight regions between the mountain road (to 99) and the Deep (160), in three bands, so
// that at every level from 100 to 159 there are at least two places to go, each with its own town, people, quests,
// lore and boss. Data in sim/farlands.js; docs/design/farlands.md.
//   node test/farlands.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { MAPS, TOWN_IDS, LAIRS } from '../src/sim/maps.js';
import { REGIONS, REGION_IDS, REGION_TOWN, regionOf, regionBand, mapKind } from '../src/sim/regions.js';
import { QUESTS, NPCS, SIGNS } from '../src/sim/story.js';
import { ENEMIES } from '../src/sim/defs.js';
import { TOWN_LAYOUT } from '../src/sim/townprops.js';
import { FAR, FAR_IDS, FAR_BANDS } from '../src/sim/farlands.js';
import { LEVELS_200 } from '../src/sim/levels200.js';
import { REGION_PRIZE, ALL_FAR_PRIZE, regionLog, FAR_REGIONS, ROAD_REGIONS } from '../src/sim/regionlog.js';
import { TITLE_BY_ID } from '../src/sim/titles.js';
import { goalsFor } from '../src/ui/goals.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared, farm } from './balance.mjs';
import { hyperBuild } from '../tools/convert/dryrun.mjs';
import './helpers/jobs.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
const run = (w, n) => { const out = []; for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); out.push(...w.events); w.events.length = 0; } return out; };

// ---- where they stand
ok(FAR_IDS.length === 8 && FAR_BANDS.map((b) => b.from).join() === '100,120,140' && FAR_BANDS.flatMap((b) => b.regions).sort().join() === [...FAR_IDS].sort().join(), 'eight regions in three bands: 100, 120 and 140');
ok(FAR_IDS.every((r) => REGIONS[r] && REGIONS[r].far) && FAR_REGIONS.join() === FAR_IDS.join() && ROAD_REGIONS.length === 7 && REGION_IDS.length === 15, 'each is a region of its own, apart from the mountain road\'s seven');
{
  const thin = [];
  for (let L = 100; L <= 159; L++) { const n = FAR_IDS.filter((r) => { const b = regionBand(r); return L >= b[0] && L <= b[1]; }).length; if (n < 2) thin.push(`${L}:${n}`); }
  ok(!thin.length, 'at every level from 100 to 159 there are two or more regions to choose from', thin.join(' '));
}
ok(FAR_IDS.every((r) => { const b = regionBand(r); return b[0] === FAR[r].from && b[1] === FAR[r].from + 19; }), 'each region spans twenty levels from its band\'s start');
ok(new Set(FAR_IDS.map((r) => FAR[r].name)).size === 8 && new Set(FAR_IDS.map((r) => FAR[r].theme)).size === 8 && FAR_IDS.every((r) => FAR[r].land && FAR[r].song), 'each has its own name, look and land');

// ---- the towns
for (const r of FAR_IDS) {
  const R = FAR[r], T = MAPS[R.town.id], first = R.maps[0].id;
  ok(T && T.safe && T.theme === 'town' && T.far === r && T.farOpen === R.from && REGION_TOWN[r] === R.town.id && regionOf(R.town.id) === r && mapKind(R.town.id) === 'town' && TOWN_IDS.includes(R.town.id) && T.blurb && TOWN_LAYOUT[R.town.id], `${T && T.name}: a safe town, opening at level ${R.from}`);
  ok(T.portals.length === 1 && T.portals[0].to === first && MAPS[first].portals.some((g) => g.to === R.town.id), `${T.name}: a way to its first land, and back`);
  const people = Object.keys(NPCS).filter((k) => NPCS[k].map === R.town.id);
  ok(people.length === 5 /* (2.77.2) and the storage keeper */ && people.filter((k) => NPCS[k].provisioner).length === 1 && people.every((k) => NPCS[k].greet && NPCS[k].idle && NPCS[k].name), `${T.name}: five people, one of them a provisioner`, people.join());
}

// ---- the lands
for (const r of FAR_IDS) {
  const R = FAR[r], ids = R.maps.map((m) => m.id);
  ok(ids.length === 4 && ids.every((id, i) => MAPS[id] && MAPS[id].far === r && regionOf(id) === r && MAPS[id].level === R.from + i * 5 && LEVELS_200[id] === MAPS[id].level), `${R.name}: four lands, five levels apart`, ids.map((id) => MAPS[id] && MAPS[id].level).join());
  ok(ids.every((id, i) => (i === 0 || MAPS[id].portals.some((g) => g.to === ids[i - 1])) && (i === 3 || MAPS[id].portals.some((g) => g.to === ids[i + 1]))), `${R.name}: walked one into the next, both ways`);
  const all = new Set(ids.flatMap((id) => Object.keys(MAPS[id].roster)));
  ok([...all].every((e) => ENEMIES[e] && ENEMIES[e].attacks && ENEMIES[e].attacks.length) && all.size >= 4, `${R.name}: ${all.size} kinds of enemy, each real and armed`, [...all].join());
  const last = MAPS[ids[3]], lair = LAIRS[ids[3]] && MAPS[LAIRS[ids[3]][0]], B = last.lairBoss;
  ok(B && ENEMIES[B] && ENEMIES[B].boss && !last.boss && lair && lair.boss === B && lair.lairOf === ids[3], `${R.name}: its boss, ${ENEMIES[B] && ENEMIES[B].name}, in a room of its own past the last land`);
}
ok(new Set(FAR_IDS.map((r) => MAPS[FAR[r].maps[3].id].lairBoss)).size === 8, 'eight bosses, one each');

// ---- the quests and what is written
for (const r of FAR_IDS) {
  const R = FAR[r], ids = R.maps.map((m) => m.id), qs = Object.entries(QUESTS).filter(([, q]) => q.far === r);
  ok(qs.filter(([, q]) => !q.goal.battle).length === 8 /* (2.123.0: and one of the coast's own battles beside them) */ && qs.every(([, q]) => NPCS[q.giver] && (q.giver === 'wren' || NPCS[q.giver].map === R.town.id) && q.level >= R.from && q.level <= R.from + 19 && q.offer && q.done), `${R.name}: eight quests at its levels, from its own people (and a letter from Wren to send you there)`, qs.map(([id, q]) => `${id}:${q.level}`).join());
  ok(qs.some(([, q]) => q.giver === 'wren' && q.goal.reach === R.town.id && q.level === R.from), `${R.name}: Wren's letter, at ${R.from}`);
  ok(qs.filter(([, q]) => q.goal.kill).every(([, q]) => !q.goal.enemy || ids.some((id) => MAPS[id].roster[q.goal.enemy])), `${R.name}: each asks for enemies that live there`);
  ok(qs.some(([, q]) => q.goal.boss === MAPS[ids[3]].lairBoss), `${R.name}: its story ends at its boss`);
  const signs = Object.values(SIGNS).filter((s) => regionOf(s.map) === r && !s.hallPre && !MAPS[s.map].starlit); // (2.14.0) a Boss Hall road's sign is its own (test/hallquests.test.mjs)
  ok(signs.length === 10 && signs.every((s) => s.title && s.text.length > 60) && [R.town.id, ...ids].every((id) => signs.filter((sg) => sg.map === id).length === 2), `${R.name}: ten glimmers of its lore, two in the town and on each land`, signs.length);
  ok(REGION_PRIZE[r] && TITLE_BY_ID[REGION_PRIZE[r].title] && TITLE_BY_ID[REGION_PRIZE[r].title].name === REGION_PRIZE[r].name, `${R.name}: a log, and a title for finishing it (${REGION_PRIZE[r] && REGION_PRIZE[r].name})`);
}
ok(new Set(Object.values(REGION_PRIZE).map((z) => z.name)).size === 15 && TITLE_BY_ID[ALL_FAR_PRIZE.title], 'fifteen region titles, none the same, and one for all of the Far Lands');

// ---- getting there: by level, from any Waygate
{
  const w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 99, 5), { visited: ['town'] }) });
  const p = w.player;
  w.loadMap('town', 'greenwood'); step(w);
  w.command({ type: 'travel', to: 'brinemark' }); step(w);
  ok(w.map.id === 'town', 'at 99 the Far Lands are not open yet');
  p.level = 100;
  w.command({ type: 'travel', to: 'brinemark' }); step(w);
  ok(w.map.id === 'brinemark' && w.inTown(p), 'at 100 the Waygate takes you to Brinemark, never walked to before');
  w.command({ type: 'travel', to: 'lampshaft' }); step(w);
  ok(w.map.id === 'brinemark', 'but not yet to Lampshaft (120)');
  w.command({ type: 'travel', to: 'town' }); step(w);
  ok(w.map.id === 'town', 'and home to Haven');
  const L = regionLog(p, 'saltmere');
  ok(L.map((x) => x.id).join() === 'town,walk,quests,signs,boss' && L.find((x) => x.id === 'town').done, 'the Saltmere\'s log: its town (walked into), its lands, quests, glimmers and boss');
}

// ---- a region's last quest is done by beating its boss, in its room
{
  const w = new World({ seed: 8, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 119, 5), { visited: ['town', 'brinemark'] }) });
  const p = w.player;
  p.quests.sm_light = { s: 'active', n: 0 };
  w.loadMap('lamproom', 'lampisle'); step(w, 2);
  const B = w.enemies.find((e) => e.def.boss);
  ok(B && B.type === 'far_lampcalls' && w.enemies.length === 1, 'the Lamp Room: the Light That Calls, alone');
  w.events.length = 0;
  w.hitEnemy(B, 1e15); const fell = run(w, 2).find((e) => e.type === 'bossFall');
  ok(fell && fell.first && fell.items >= 5 && regionLog(p, 'saltmere').find((x) => x.id === 'boss').done, 'it drops its hoard, the first time with its gift, and the Saltmere\'s log counts it', JSON.stringify(fell));
  ok(w.questState('sm_light') === 'ready' && (p.bossKills.far_lampcalls || 0) >= 1, 'beaten: Putting Out the Light is ready to hand in', w.questState('sm_light') + ' ' + JSON.stringify(p.bossKills));
}

// ---- the goals page: a far log shows from ten levels short
{
  const at = (lv) => { const w = new World({ seed: 4, mode: 'explore', cls: 'archer', save: Object.assign(geared('archer', lv, 4), { visited: ['town'] }) }); step(w, 4); return goalsFor(w).filter((g) => g.id.startsWith('log_')).map((g) => g.id); };
  const low = at(45), near = at(92);
  ok(!low.some((id) => FAR_IDS.includes(id.slice(4))) && near.includes('log_saltmere') && !near.includes('log_ironroot'), 'at 45 none of the Far Lands\' logs; at 92 the first band\'s', near.join());
}

// ---- all eight finished: one more title
{
  const w = new World({ seed: 5, mode: 'explore', cls: 'mage', save: Object.assign(geared('mage', 150, 6), { visited: ['town'] }) });
  const p = w.player;
  p.regionsDone = [...FAR_IDS.slice(0, 7)];
  ok(!run(w, 60).some((e) => e.type === 'regionDone' && e.region === 'farlands'), 'seven of eight: not yet');
  const gold = p.gold;
  p.regionsDone.push(FAR_IDS[7]);
  const d = run(w, 60).filter((e) => e.type === 'regionDone');
  ok(d.length === 1 && d[0].region === 'farlands' && d[0].title === ALL_FAR_PRIZE.name && p.gold === gold + ALL_FAR_PRIZE.gold && !p.regionsDone.includes('votum'), 'all eight: Walker of the Far Lands, paid once (and the mountain road\'s own stays its own)');
  ok(!run(w, 120).some((e) => e.type === 'regionDone'), 'once');
}

// ---- a hero of the band's level, in the gear of that point of the climb, can farm it (a bot, 90 seconds a map;
// one more try on a miss, as in sim.test)
for (const [map, level, rarity, plus] of [['tidewrack', 102, 5, 0], ['heldbreath', 112, 5, 2], ['glittervein', 131, 6, 0], ['kitewind', 151, 6, 3]]) {
  const sv = geared('warrior', level, rarity);
  for (const k in sv.equipped) { sv.equipped[k].plus = plus; sv.equipped[k].stars = Math.round(plus / 2); }
  sv.hyper = hyperBuild(level);
  sv.slot1 = 'elixir'; sv.use = [{ id: 'elixir', n: 30 }, ...(sv.use || [])];
  const go = (seed) => farm({ cls: 'warrior', map, level, minutes: 1.5, parrySkill: 0.6, seed, save: JSON.parse(JSON.stringify(sv)) });
  const good = (o) => o.kills >= 5 && o.downs <= 1;
  const a = go(3), b = good(a) ? null : go(4);
  ok(good(a) || good(b), `a level ${level} warrior (rarity ${rarity}, +${plus}) can farm ${MAPS[map].name}`, [a, b].filter(Boolean).map((o) => `${o.kills} kills, ${o.downs} downs`).join('; '));
}

{ // (2.51.1) an ordinary blow in the Far Lands is an ordinary blow: at 139 one took up to 72% of a Samurai (the lands had run away from the gear in them)
  const { farBite } = await import('../src/sim/levels200.js'), { realmHero } = await import('../src/sim/realmhero.js'), { World } = await import('../src/sim/world.js');
  const bad = [];
  for (const map of ['gullcry', 'barrow', 'railtunnels', 'drownedthrone', 'lowerterraces', 'spineridge', 'kitewind', 'marrowpits']) {
    const w = new World({ seed: 5, mode: 'explore', cls: 'rogue', save: realmHero({ cls: 'rogue', spec: 'corsair', level: MAPS[map].level + 4 }) }), p = w.player; w.loadMap(map, MAPS[map].portals[0].to);
    let most = 0, sum = 0, n = 0;
    for (const e of w.enemies) { if (e.def.boss || e.elite || e.rare) continue; for (const a of e.def.attacks) { p.hp = p.stats.maxHp; p.invuln = 0; p.arriveT = 0; p.shield = 0; w.hitPlayer(a.dmg * e.dmgMult, { parryable: false, src: e }); const k = 1 - p.hp / p.stats.maxHp; p.dead = false; if (k > 0) { most = Math.max(most, k); sum += k; n++; } } }
    if (!(n > 10) || most > 0.36 || sum / n > 0.2 || sum / n < 0.05) bad.push(`${map}: most ${(most * 100).toFixed(0)}%, mean ${(sum / n * 100).toFixed(0)}% of ${n}`);
  }
  ok(!bad.length && farBite(100) === 1 && farBite(139) < 0.45, 'no ordinary blow takes more than about a third of a Corsair of the land\'s level, and they are felt', bad.join(' | '));
}
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
