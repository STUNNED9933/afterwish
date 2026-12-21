// (1.93) Things to look forward to: level milestones (sim/milestones.js, World.milestoneGive) and region logs
// (sim/regionlog.js, World.lookForwardStep), their titles (sim/titles.js) and their goals (ui/goals.js).
//   node test/lookforward.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { REGIONS, REGION_IDS as ALL_REGION_IDS, REGION_TOWN } from '../src/sim/regions.js';
import { QUESTS, SIGNS, NPCS } from '../src/sim/story.js';
import { expToNext } from '../src/sim/defs.js';
import { rollItem, SLOTS } from '../src/sim/items.js';
import { MILESTONES, MILESTONE_AT, nextMilestone, milestonesHad, milestoneSays, milestonesOwed } from '../src/sim/milestones.js';
import { REGION_PRIZE, ALL_REGIONS_PRIZE, regionParts, regionLog, regionDone, regionCount } from '../src/sim/regionlog.js';
import { TITLE_BY_ID, hasTitle } from '../src/sim/titles.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { goalsFor, GOAL_GROUPS } from '../src/ui/goals.js';
import { geared } from './balance.mjs';
// (level 200) these are the mountain road's seven; the Far Lands have their own test (farlands.test.mjs)
const REGION_IDS = ALL_REGION_IDS.filter((r) => !REGIONS[r].far);
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, n = 1) => { const evs = []; for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const levelTo = (w, L) => { const p = w.player; while (p.level < L) w.gainExp(expToNext(p.level) * 1.01); const evs = w.events.slice(); w.events.length = 0; return evs; };

// ---- the table
// (2.17.0) and on to 200: the second hundred levels had none (Ko Ko, 22 December 2026: "can you fix the progression?")
ok(MILESTONES.length === 20 && MILESTONES.every((M, i) => M.level === (i + 1) * 10) && MILESTONES.every((M) => MILESTONE_AT[M.level] === M), 'a milestone at every tenth level, 10 to 200');
ok(MILESTONES.every((M) => M.rarity >= 4 && M.rarity <= 6 && M.sand > 0 && M.gold > 0) && MILESTONES.every((M, i) => !i || (M.sand > MILESTONES[i - 1].sand && M.gold > MILESTONES[i - 1].gold)), 'each gives gear of a set rarity, Sand and gold, more each time');
ok([30, 60, 100, 200].every((L) => MILESTONE_AT[L].rarity === 6 && MILESTONE_AT[L].title && MILESTONE_AT[L].job) && MILESTONE_AT[10].job === 'First Job' && MILESTONES.filter((M) => M.title).length === 4, 'the Second, Third, Fourth and (2.17.0) Fifth Job levels give an Immortal and a title');
ok([50, 100, 150, 200].every((L) => MILESTONE_AT[L].ward === 1) && MILESTONES.filter((M) => M.ward).length === 4, 'an Anvil Ward at 50 and at 100, and (2.17.0) at 150 and 200');
ok(/an Immortal piece for your weakest slot, 6 Recasting Sand, 1,800 gold, a Bag Expansion Token and a title/.test(milestoneSays(MILESTONE_AT[30])) && /a Mythic piece.*2 Recasting Sand and 600 gold/.test(milestoneSays(MILESTONE_AT[10])), 'what one gives, in a sentence', milestoneSays(MILESTONE_AT[30]));

// ---- a new hero
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'mage' }), p = w.player;
  const first = run(w, 40);
  ok(Array.isArray(p.milestones) && p.milestones.length === 0 && !first.some((e) => e.type === 'milestoneBack') && !(p.misc.sand > 0) && p.gold === 0, 'a new hero has had none, and is owed nothing');
  ok(nextMilestone(p).level === 10 && milestonesHad(p) === 0, 'the next is level 10');
  const before9 = levelTo(w, 9);
  ok(!before9.some((e) => e.type === 'milestone') && p.milestones.length === 0, 'nothing before level 10');
  const empty = SLOTS.filter((s) => !p.equipped[s]);
  const evs = levelTo(w, 10), m = evs.find((e) => e.type === 'milestone');
  ok(m && m.level === 10 && m.item && m.item.rarity === 4 && m.item.ilvl === 10 && m.sand === 2 && m.gold === 600 && !m.ward && !m.title, 'level 10: a Mythic piece of level 10, 2 Sand, 600 gold', m && `${m.item.name} r${m.item.rarity} i${m.item.ilvl}`);
  ok(p.milestones.join() === '10' && p.misc.sand === 2 && p.gold === 600, 'paid, and written down');
  ok(empty.length > 0 && empty.includes(m.slot) && p.equipped[m.slot] === m.item, 'it fills an empty slot first, and is worn at once', `${m.slot} of ${empty.join()}`);
  ok(m.hero === w.cur.pid || m.hero === 0, 'the event is the hero\'s own');
  // once
  w.milestoneGive(10);
  ok(p.milestones.join() === '10' && p.misc.sand === 2 && p.gold === 600 && !w.events.some((e) => e.type === 'milestone'), 'never twice');
  const again = new World({ seed: 3, mode: 'explore', cls: 'mage', save: w.toSave() });
  const evs2 = run(again, 40);
  ok(again.player.milestones.join() === '10' && again.player.misc.sand === 2 && !evs2.some((e) => e.type === 'milestoneBack' || e.type === 'milestone'), 'saved and loaded: still had, nothing paid again');
  const evs3 = levelTo(w, 31);
  const got = evs3.filter((e) => e.type === 'milestone');
  ok(got.length === 2 && got[0].level === 20 && got[1].level === 30 && got[1].item.rarity === 6 && got[1].item.boss && !got[1].item.effect /* (gear rework) boss gear with Immortal flames, stats only */ && got[1].title === 'roadworn', 'level 20, then 30 with its Immortal and its title', got.map((e) => `${e.level}:r${e.item.rarity}`).join());
  ok(hasTitle(p, 'roadworn') && !hasTitle(p, 'fartravelled') && TITLE_BY_ID.roadworn.name === 'Roadworn' && /level 30/.test(TITLE_BY_ID.roadworn.how), 'Roadworn is the hero\'s; Far-Travelled is not yet');
  // a rebirth does not hand them out again
  const next = rebirthSave(Object.assign(w.toSave(), { level: 100 }), () => null);
  ok(next.level === 1 && next.milestones.join() === '10,20,30', 'a rebirth keeps the list: once a hero, not once a life', JSON.stringify(next.milestones));
  const old = rebirthSave({ v: 2, cls: 'mage', level: 100, equipped: {}, bag: [] }, () => null);
  ok(old.milestones.length === 10, 'and a rebirth from a save without a list counts what that life was past');
}

// ---- the weakest slot, and a full bag
{
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 39, 3), { milestones: [10, 20, 30] }) }), p = w.player;
  run(w, 4);
  let s = 3;
  const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  p.equipped.boots = rollItem(rng, 12, { weights: [0, 1, 0, 0, 0, 0, 0], slot: 'boots' }); // far the weakest
  const before = p.equipped.boots;
  const m = levelTo(w, 40).find((e) => e.type === 'milestone');
  ok(m && m.slot === 'boots' && m.item.rarity === 5 && m.item.tier === 30 /* (gear rework) the tier a level 40 hero wears */, 'with every slot filled: the weakest slot (lowest level and rarity)', m && m.slot);
  ok(p.bag.includes(m.item) && p.equipped.boots === before, 'it goes to the bag (the hero chooses to wear it)');
  // an Eternal's slot is last
  const e = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 39, 3), { milestones: [10, 20, 30] }) }), q = e.player;
  run(e, 4);
  q.equipped.boots = Object.assign(rollItem(rng, 12, { weights: [0, 1, 0, 0, 0, 0, 0], slot: 'boots' }), { eternal: true });
  const m2 = levelTo(e, 40).find((x) => x.type === 'milestone');
  ok(m2 && m2.slot !== 'boots', "never for an Eternal's slot while another is worn", m2 && m2.slot);
  // a full bag: the piece lies at the hero's feet, theirs alone
  const f = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 39, 3), { milestones: [10, 20, 30] }) }), r = f.player;
  run(f, 4);
  while (r.bag.length < f.bagSize(r)) r.bag.push(rollItem(rng, 30, { slot: 'ring' }));
  const loot0 = f.loot.length;
  const m3 = levelTo(f, 40).find((x) => x.type === 'milestone');
  ok(m3 && f.loot.length === loot0 + 1 && f.loot[f.loot.length - 1].item === m3.item && f.loot[f.loot.length - 1].owner === f.cur.pid, 'a full bag: it is on the ground at your feet, yours alone');
  // its own roll stream
  const a = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: { v: 2, level: 19, milestones: [10] } }), b = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: { v: 2, level: 19, milestones: [10] } });
  run(a, 2); run(b, 2);
  a.milestoneGive(20);
  ok(a.rng() === b.rng(), "the gift has its own luck: it moves no other roll");
  // not in the Weekly Echo
  const t = new World({ seed: 9, mode: 'explore', cls: 'rogue', save: { v: 2, level: 19, milestones: [10] } });
  t.trial = { on: true };
  t.milestoneGive(20);
  ok(t.player.milestones.join() === '10', 'none in a trial');
}

// ---- a hero from before milestones
{
  const O = milestonesOwed(64);
  ok(O.had.join() === '10,20,30,40,50,60' && O.sand === 2 + 4 + 6 + 8 + 10 + 12 && O.gold === 600 * (1 + 2 + 3 + 4 + 5 + 6) && O.ward === 1 && milestonesOwed(9).had.length === 0, 'what a level is already past: its Sand, gold and Wards');
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 64, gold: 10 } }), p = w.player;
  ok(p.milestones === null, 'a save without a list is known as one');
  const evs = run(w, 40), back = evs.filter((e) => e.type === 'milestoneBack');
  ok(back.length === 1 && back[0].n === 6 && back[0].sand === 42 && back[0].ward === 1 && p.misc.sand === 42 && p.misc.ward === 1 && p.gold === 10 + O.gold && p.milestones.join() === O.had.join(), 'made good on its first step out in the world, once: Sand, gold and a Ward, not the gear', JSON.stringify(back));
  ok(!run(w, 200).some((e) => e.type === 'milestoneBack') && p.misc.sand === 42, 'not again');
  const again = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: w.toSave() });
  ok(!run(again, 60).some((e) => e.type === 'milestoneBack') && again.player.misc.sand === 42 && again.player.gold === p.gold, 'nor after saving and loading');
  ok(levelTo(again, 70).some((e) => e.type === 'milestone' && e.level === 70) && again.player.milestones.includes(70), 'and its next milestone is the next one above it');
}

// ---- region logs: what they are made of
{
  ok(REGION_IDS.every((r) => REGION_PRIZE[r] && TITLE_BY_ID[REGION_PRIZE[r].title] && TITLE_BY_ID[REGION_PRIZE[r].title].name === REGION_PRIZE[r].name) && new Set(REGION_IDS.map((r) => REGION_PRIZE[r].name)).size === 7 && TITLE_BY_ID[ALL_REGIONS_PRIZE.title], 'every region has a prize and a title of its own, and there is one for all seven');
  const P = Object.fromEntries(REGION_IDS.map((r) => [r, regionParts(r)]));
  ok(REGION_IDS.every((r) => P[r].town === REGION_TOWN[r] && P[r].walk.length >= 2 && P[r].quests.length >= 4 && P[r].signs.length >= 6), 'each has its town, two or more maps to walk, four or more quests and six or more glimmers', REGION_IDS.map((r) => `${r}:${P[r].walk.length}/${P[r].quests.length}/${P[r].signs.length}`).join(' '));
  ok(REGION_IDS.filter((r) => P[r].bosses.length).join() === 'marches,gloomcap,starfall' && P.marches.bosses[0] === 'boss' && P.starfall.bosses[0] === 'boss3', 'three have a boss: the Warden, the Gardener, The Unmade');
  ok(REGION_IDS.filter((r) => P[r].danger.length === 1).length === 6 && P.starfall.danger.length === 0, 'six have a danger map; the Starfall has none');
  ok(REGION_IDS.filter((r) => P[r].field.length).join() === 'greenwood,frostfall,sunscar,stormspire' && REGION_IDS.every((r) => P[r].bosses.length + P[r].field.length === 1), '(1.95) the other four have a field boss: every region has exactly one boss of one kind or the other');
  const late = REGION_IDS.flatMap((r) => [...P[r].walk, ...P[r].danger, ...P[r].signs.map((s) => SIGNS[s].map)]).filter((id) => MAPS[id].unlock || MAPS[id].fromTier);
  ok(late.length === 0, 'nothing that opens only after The Unmade is in a log', [...new Set(late)].join());
  ok(REGION_IDS.every((r) => r === 'greenwood' || P[r].quests.every((id) => NPCS[QUESTS[id].giver].map === P[r].town)) && P.marches.quests.join() === 'cw_kilns,cw_hollow,cw_ruts,cw_smoulder', "a region's quests are its town's people's", P.marches.quests.join());
  ok(P.greenwood.quests.includes('road') && P.greenwood.quests.includes('spit') && !P.greenwood.quests.includes('knights') && !P.greenwood.quests.some((id) => QUESTS[id].cls || QUESTS[id].cat === 'feature'), "the Greenwood's are Haven's below level 20");
}

// ---- a log, counted and finished
{
  const w = new World({ seed: 4, mode: 'explore', cls: 'archer', save: { v: 2, level: 45, milestones: [10, 20, 30, 40] } }), p = w.player;
  run(w, 40);
  const L0 = regionLog(p, 'frostfall');
  ok(L0.map((x) => x.id).join() === 'town,walk,quests,signs,field,danger,elder' && L0.every((x) => !x.done && x.have === 0) && !regionDone(p, 'frostfall'), 'Frostfall, untouched: seven lines ((1.95) with its field boss, (1.97) and its elder), none done', L0.map((x) => `${x.id}:${x.have}/${x.need}`).join());
  ok(regionLog(p, 'greenwood').find((x) => x.id === 'town').done, 'Haven is found from the start');
  const P = regionParts('frostfall');
  p.visited.push('hearthstead', 'frost');
  ok(regionLog(p, 'frostfall').find((x) => x.id === 'town').done && regionLog(p, 'frostfall').find((x) => x.id === 'walk').have === 1 && /Stillwater Tarn/.test(regionLog(p, 'frostfall').find((x) => x.id === 'walk').next), 'walked into the town and one map: counted, and the line says what is left');
  p.visited.push('tarn');
  for (const id of P.quests) p.quests[id] = { s: 'done', n: 1 };
  for (const id of P.signs) if (!p.signs.includes(id)) p.signs.push(id);
  ok(regionCount(p, 'frostfall').have === 4 && /It walks Stillwater Tarn, at the far end \(level 49\)/.test(regionLog(p, 'frostfall').find((x) => x.id === 'field').next), '(1.95) the White Howl is still to beat, and the line says where it walks');
  p.fieldKills.whitehowl = 1;
  ok(regionCount(p, 'frostfall').have === 5 && !regionDone(p, 'frostfall') && /Long Night.*62 to 68.*Come back stronger/.test(regionLog(p, 'frostfall').find((x) => x.id === 'danger').next), 'all but the danger map and its elder: five of seven, and it says to come back stronger');
  ok(!run(w, 60).some((e) => e.type === 'regionDone') && !p.regionsDone.length, 'not paid until every line is done');
  const gold = p.gold, sand = p.misc.sand || 0;
  p.visited.push('longnight');
  // (1.97) the elder on the Long Night is the last line
  ok(regionCount(p, 'frostfall').have === 6 && !run(w, 60).some((e) => e.type === 'regionDone') && /far end of The Long Night, level 68/.test(regionLog(p, 'frostfall').find((x) => x.id === 'elder').next) && regionLog(p, 'frostfall').find((x) => x.id === 'elder').name === 'Beat The Long Watcher', '(1.97) set foot on the Long Night: six of seven, and the Long Watcher is still to beat');
  p.fieldKills.longwatcher = 1;
  const evs = run(w, 60), d = evs.filter((e) => e.type === 'regionDone');
  ok(regionDone(p, 'frostfall') && d.length === 1 && d[0].region === 'frostfall' && d[0].title === 'Hearth-Guest' && p.regionsDone.join() === 'frostfall', 'the last line done: the log is finished, said once');
  ok(p.gold === gold + REGION_PRIZE.frostfall.gold && (p.misc.sand || 0) === sand + REGION_PRIZE.frostfall.sand && hasTitle(p, 'log_frostfall') && !hasTitle(p, 'log_marches'), 'it pays its Sand and gold, and the title Hearth-Guest is the hero\'s');
  ok(!run(w, 120).some((e) => e.type === 'regionDone') && p.gold === gold + REGION_PRIZE.frostfall.gold, 'once');
  const again = new World({ seed: 4, mode: 'explore', cls: 'archer', save: w.toSave() });
  ok(!run(again, 60).some((e) => e.type === 'regionDone') && again.player.regionsDone.join() === 'frostfall' && hasTitle(again.player, 'log_frostfall'), 'saved and loaded: still finished, not paid again');
  // a boss line
  ok(regionLog(p, 'marches').find((x) => x.id === 'boss') && !regionLog(p, 'marches').find((x) => x.id === 'boss').done, 'the Marches ask for the Warden');
  p.bossKills.boss = 1;
  ok(regionLog(p, 'marches').find((x) => x.id === 'boss').done, 'beaten: counted');
  // all seven
  for (const r of REGION_IDS) {
    const Z = regionParts(r);
    for (const id of [Z.town, ...Z.walk, ...Z.danger]) if (!p.visited.includes(id)) p.visited.push(id);
    for (const id of Z.quests) p.quests[id] = { s: 'done', n: 1 };
    for (const id of Z.signs) if (!p.signs.includes(id)) p.signs.push(id);
    for (const b of Z.bosses) p.bossKills[b] = 1;
    for (const f of [...Z.field, ...Z.elder]) p.fieldKills[f] = 1;
  }
  const wards = p.misc.ward || 0;
  const all = run(w, 60).filter((e) => e.type === 'regionDone');
  ok(all.length === 7 && all[6].region === 'votum' && all[6].title === 'Wayfarer of Votum' && p.regionsDone.length === 8 && hasTitle(p, 'log_votum') && (p.misc.ward || 0) === wards + 1, 'all seven finished: six more, and then Wayfarer of Votum with an Anvil Ward', all.map((e) => e.region).join());
  const kept = rebirthSave(Object.assign(w.toSave(), { level: 100 }), () => null);
  ok(kept.regionsDone.length === 8, 'a rebirth keeps the finished logs');
}

// ---- the Goals window
{
  ok(GOAL_GROUPS.map((G) => G.id).join() === 'grow,explore,hunt,collect', 'a new group, Explore, after Grow');
  const w = new World({ seed: 4, mode: 'explore', cls: 'archer', save: { v: 2, level: 45, milestones: [10, 20, 30, 40], visited: ['town', 'greenwood', 'fen', 'ridge', 'keep', 'frost'] } });
  run(w, 4);
  const G = goalsFor(w), ms = G.find((g) => g.id === 'milestone'), logs = G.filter((g) => g.group === 'explore' && g.id.startsWith('log_')), eld = G.find((g) => g.id === 'elders');
  ok(ms && ms.group === 'grow' && ms.have === 4 && ms.need === 20 /* (2.17.0) twenty: on to 200 */ && /Level 50: an Ancient piece.*Anvil Ward \(you are 45\)/.test(ms.next), 'Level milestones: four of twenty, and the next one said', ms && ms.next);
  ok(logs.length === 7 && logs.map((g) => g.id).join() === REGION_IDS.map((r) => 'log_' + r).join(), 'a log for each region');
  ok(eld && eld.group === 'explore' && eld.have === 0 && eld.need === 6 && eld.open && /The Heartwood, at the far end of The Old Growth \(level 38\).*Came Back Stronger/.test(eld.next), '(1.97) the elders: none of six, and the first one said', eld && eld.next);
  const fr = logs.find((g) => g.id === 'log_frostfall'), far = logs.find((g) => g.id === 'log_starfall');
  ok(fr.open && fr.have === 0 && fr.need === 7 && /Hearth-Guest/.test(fr.next) && /Walk into Hearthstead/.test(fr.next), 'Frostfall is open, counted, and says what is next and what finishing it gives', fr.next);
  ok(!far.open && /Levels 80 to 99/.test(far.next), 'the Starfall is listed, greyed, until the hero is near its levels', far.next);
  w.player.regionsDone = ['frostfall'];
  ok(goalsFor(w).find((g) => g.id === 'log_frostfall').done, 'a paid log is done');
}

// ---- (2.17.0) milestones added after a hero passed them (110 to 200): their Sand, gold and Wards once, no gear
{
  const sv = { v: 2, level: 152, cls: 'warrior', milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], gold: 0 };
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: sv }), p = w.player;
  const sand0 = (p.misc && p.misc.sand) || 0, gold0 = p.gold, bag0 = p.bag.length;
  const evs = run(w, 70);
  const back = evs.find((e) => e.type === 'milestoneBack');
  const owed = MILESTONES.filter((M) => M.level > 100 && M.level <= 152);
  ok(back && back.n === 5 && [110, 120, 130, 140, 150].every((L) => p.milestones.includes(L)) && !p.milestones.includes(160), 'a level 152 hero with the first ten is paid for 110 to 150, once', JSON.stringify(back || null));
  ok(p.misc.sand - sand0 === owed.reduce((a, M) => a + M.sand, 0) && p.gold - gold0 === owed.reduce((a, M) => a + M.gold, 0) && p.bag.length === bag0, 'their Sand and gold, and no gear');
  ok(!run(w, 70).some((e) => e.type === 'milestoneBack') && nextMilestone(p).level === 160, 'not twice; the next is 160');
  levelTo(w, 160);
  ok(p.milestones.includes(160), 'and the level 160 one comes with the level');
}

console.log(`look forward: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
