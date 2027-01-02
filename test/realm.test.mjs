// (2.12.0) The Test Realm (sim/realm.js, sim/realmhero.js, ui/realm.js): test heroes built as a player of their level
// has them, the realm's EXP rate and Level button, its power counts, and the set-ups in "Try what's new".
import { onMind } from '../src/ui/jobbubble.js';
import { LIVES } from '../src/sim/lives.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero, storyChain, realmGear, seenDrops } from '../src/sim/realmhero.js';
import { realmStats, REALM } from '../src/sim/realm.js';
import { TRY_NEW } from '../src/ui/realm.js';
import { QUESTS } from '../src/sim/story.js';
import { COMBO_SETS } from '../src/sim/shieldwork.js';
import { SPECS } from '../src/sim/talents.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { mountsOf } from '../src/sim/mounts.js';
import { MAPS } from '../src/sim/maps.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const run = (w, secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); w.events.length = 0; } };

// --- the heroes
for (const [cls, L, spec] of [['archer', 1], ['warrior', 15], ['rogue', 40, 'shadowdancer'], ['mage', 75], ['warrior', 130, 'samurai']]) {
  const s = realmHero({ cls, level: L, spec, seed: 3 });
  const w = new World({ seed: 2, mode: 'explore', cls, save: s }), p = w.player;
  ok(p.level === L && s.testHero && s.realm, `${cls} ${L}: the level asked for, marked a test hero`, `${p.level}`);
  ok(!!p.job1 === L >= 10 && !!p.job2 === L >= CONFIG.SPEC_LEVEL && !!p.job3 === L >= 60, `${cls} ${L}: the jobs of the level passed, no more`);
  if (L >= CONFIG.SPEC_LEVEL) ok(p.spec === (spec || Object.keys(SPECS).find((k) => SPECS[k].cls === cls)), `${cls} ${L}: in the subclass asked for`, p.spec);
  else ok(!p.spec, `${cls} ${L}: no subclass before level ${CONFIG.SPEC_LEVEL}`);
  ok((p.skillPoints || 0) === 0 && (!w.tree() || ['j1', 'j2', 'j3', 'j4'].every((t) => !w.tabOpen(t) || w.tabPoints(t) <= 0)), `${cls} ${L}: every skill point spent, as Auto spends them`, `${p.skillPoints} ${['j1', 'j2', 'j3', 'j4'].map((t) => w.tabOpen(t) ? w.tabPoints(t) : '-')}`);
  const behind = storyChain().filter((id) => (QUESTS[id].level || 1) < L);
  ok(behind.every((id) => p.quests[id] && p.quests[id].s === 'done') && storyChain().filter((id) => (QUESTS[id].level || 1) > L).every((id) => !p.quests[id]), `${cls} ${L}: the main story caught up to the level, nothing past it`);
  ok(Object.values(p.equipped).filter(Boolean).length === 5 && Object.values(p.equipped).every((it) => it && it.ilvl <= Math.max(1, L) && it.ilvl >= Math.min(1, L) && it.ilvl >= L - 20), `${cls} ${L}: a full set of gear of the level or a little below`);
  ok(Array.isArray(s.use) && s.use.length >= 1, `${cls} ${L}: potions in the bag`);
}
{
  const fresh = realmHero({ cls: 'archer', level: 40, story: false, seed: 4 });
  ok(Object.keys(fresh.quests || {}).length === 0, 'story off: the story starts from the beginning');
  // typical gear is the best of what drops: better, on the whole, than the balance baseline's all-Uncommon
  let a = 0, b = 0, s = 9;
  const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 40; i++) { a += realmGear(rng, 'archer', 40, 'weapon', 'typical').rarity; b += realmGear(rng, 'archer', 40, 'weapon', 'base').rarity; }
  ok(a / 40 > b / 40 && b === 40, 'typical gear (the best drop of several) is better than the baseline Uncommon set', `${a / 40}`);
  ok(seenDrops(1) === 3 && seenDrops(200) === 20, 'a few drops to pick from early on, more later');
}

// --- every "Try what's new" set-up makes a hero who has the thing to try, open
// (2.103.2) an entry that says where it lands lands there, with every path it may be opened as (?try=<id>&as=<path>)
for (const t of TRY_NEW.filter((x) => x.lands)) for (const as of [t.spec, 'bulwark', 'windrunner', 'corsair', 'frostbinder', 'dawnwing']) {
  const cls = as ? SPECS[as].cls : t.cls, h = realmHero({ cls, spec: as, level: t.level, gear: 'typical', story: true, seed: 5 }); for (const q of t.quests || []) h.quests[q] = { s: 'done', n: 1 };
  const w = new World({ seed: 2, mode: 'explore', cls, save: Object.assign({}, h, { testHero: true, realm: true }, t.savePatch || {}), realm: {} }); w.step(CONFIG.TICK); if (t.map) w.goMap(t.map, null); if (t.cmd) { w.command(t.cmd); } run(w, 1);
  ok(Array.isArray(t.points) && t.points.length > 0 && t.points.every((x) => x.length < 170), `${t.id}: says what to try`);
  if (t.lands === 'floor') ok(w.delve && w.delve.floor === t.cmd.n && w.delve.state === 'fight' && !w.delve.clock, `${t.id} as ${as}: on the floor, its clock waiting for the first room` /* (2.107.0: a floor's rooms are empty until they are walked into; test/floors.test.mjs walks them) */, w.map.id);
  if (t.lands === 'moves' && as === t.spec) ok(w.player.spec === t.spec && w.enemies.filter((e) => !e.dead).length >= 5 && Object.keys(COMBO_SETS[as]).every((k) => w.abilityUnlocked(k)), `${t.id}: five to try it on, and every key of it open`);
  if (t.lands === 'crowd' && as === t.spec) ok(w.player.spec === t.spec && w.enemies.filter((e) => !e.dead).length === 9 && w.abilityUnlocked(t.has[0]), `${t.id}: nine to try it on, and its key open`);
  if (t.lands === 'bosses') ok(w.bossWhy('wardengate', 'nightmare') === null && (w.command({ type: 'bossEnter', key: 'wardengate', diff: 'nightmare' }), run(w, 1), w.command({ type: 'bossReady' }), run(w, 5), w.enemies.some((e) => e.type === 'boss' && !e.lairHold && e.lairDiff === 'nightmare')), `${t.id} as ${as}: in by the window, on Nightmare`, w.map.id);
  if (t.lands === 'merchant') ok(w.merchant && w.merchant.stock.length >= 8 && w.player.tickets >= 200, `${t.id} as ${as}: the merchant is there, and money for him`);
  if (t.lands === 'rune') { const ev = w.happening; w.player.x = w.player.px = ev.x; w.player.z = w.player.pz = ev.z; run(w, 1); ok(w.player.rune && w.player.rune.k === 'lances' && w.player.runeLeft > 0, `${t.id} as ${as}: walked into, and taken`); }
  if (t.lands === 'plants' && as === t.spec) ok(w.enemies.filter((e) => !e.dead && e.realmBrought).length === 9 /* (the meadow has its own as well) */ && w.abilityUnlocked('w') && w.abilityUnlocked('x') && w.kit.x.sig === 'elder', `${t.id}: nine to try them on, and both keys open`);
  if (t.lands === 'job' && as === t.spec) { const have = () => ['x', 'r', 'w', 'c'].filter((k) => w.abilityUnlocked(k)).length, at = [have(), w.newSkillsWaiting()]; w.treeAuto(); at.push(have()); for (let i = 0; i < 3; i++) { w.command({ type: 'realm', do: 'level', n: 1 }); run(w, 0.1); } at.push(w.newSkillsWaiting()); ok(at.join() === '0,1,1,1', `${t.id}: nothing learnt, one to choose, and another three levels on`, at.join()); } // (2.112.0) sim/pace.js
  if (t.lands === 'job2' && as === t.spec) ok(!w.player.spec && w.player.level === 30 && !!onMind(w) && !!onMind(w).quest, `${t.id}: the 2nd Job is on their mind`, JSON.stringify(onMind(w)));
  if (t.lands === 'glimmer') { ok(w.map.id === 'greenwood' && w.interactables().some((o) => o.id === 'green2' && Math.hypot(o.x - w.player.x, o.z - w.player.z) < 1.8), `${t.id} as ${as}: beside the glimmer`, w.map.id); }
  if (t.lands === 'top') ok(w.map.id === 'skyroad' && w.player.level === 200, `${t.id} as ${as}: on the Sky Road at 200`, w.map.id);
  if (t.lands === 'packs') ok(w.map.id === t.map && w.enemies.filter((e) => !e.dead && e.pack).length > 20 /* (2.127.0) the crowd is in Gloomcap Hollow */, `${t.id} as ${as}: packs in ${t.map}`, w.enemies.length);
  if (t.lands === 'lacuna') ok(w.map.id === 'glade' && w.player.level === 176, `${t.id} as ${as}: in the glade at 176`, w.map.id);
  if (t.lands === 'roads') ok(w.map.id === t.map && w.patrol && w.patrol.band.length === 2 && Math.hypot(w.patrol.band[0].x - w.player.x, w.patrol.band[0].z - w.player.z) < 11, `${t.id}: on the road, two of the watch in sight`, `${w.map.id} ${w.patrol && Math.hypot(w.patrol.band[0].x - w.player.x, w.patrol.band[0].z - w.player.z)}`); // (2.115.0)
  if (t.lands === 'battle') ok(w.delve && w.delve.battle && w.delve.band.length >= 1, `${t.id}: at the gate, with the watch`, w.map.id); // (2.114.0)
  if (t.lands === 'path' && as === t.spec) ok(w.map.id === 'town' && !w.player.spec && !w.specNeedsTrial() && w.player.level === 30, `${t.id}: a path to choose, and nothing in the way`, `${w.player.level} ${w.player.spec}`);
  if (t.lands === 'start') ok(w.map.id === 'town' && w.player.level === 1, `${t.id} as ${as}: in town at level 1`, w.player.level);
  if (t.lands === 'dream') ok(w.map.id === 'town' && LIVES[as] && LIVES[as].length > 0, `${t.id} as ${as}: in town, and there is a dream to have`);
  if (t.lands === 'windows') ok(w.map.id === 'town', `${t.id} as ${as}: in town`);
  if (t.lands === 'journal') ok(w.map.id === 'town', `${t.id} as ${as}: in town`, w.map.id);
  if (t.lands === 'mounts') { w.command({ type: 'mount' }); run(w, 2); ok(mountsOf(w.player).length === 5 && w.player.mnt && w.player.mnt.s === 'on', `${t.id} as ${as}: owns all five, and rides`, JSON.stringify(w.player.mnt)); }
}
for (const t of TRY_NEW) {
  const s = realmHero({ cls: t.cls, spec: t.spec || null, level: t.level, seed: 5 });
  const w = new World({ seed: 2, mode: 'explore', cls: t.cls, save: s, realm: {} });
  const [slot, name] = t.has;
  ok(w.kit[slot] && (!name || w.kit[slot].name === name) && w.abilityUnlocked(slot), `try "${t.name}": a ${t.cls} of level ${t.level} has ${name || slot} open`, w.kit[slot] && w.kit[slot].name);
  ok(t.look && t.look.length > 30 && /^\d+\.\d+\.\d+$/.test(t.added), `try "${t.name}": says what to look for, and when it came`);
}
{
  const t = TRY_NEW.find((x) => x.id === 'jobups');
  const w = new World({ seed: 2, mode: 'explore', cls: t.cls, save: realmHero({ cls: t.cls, level: t.level, seed: 5 }) });
  ok(w.evoTierOpen(0) && w.evoTierOpen(1), 'the job upgrades set-up has the 2nd and 3rd Jobs\' upgrades');
}

// --- the realm's switches
const mk = (realm) => new World({ seed: 11, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', level: 20, seed: 6 }), realm });
{
  const one = mk({}), five = mk({ exp: 5 }), none = new World({ seed: 11, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', level: 20, seed: 6 }) });
  one.gainExp(100); five.gainExp(100); none.gainExp(100);
  ok(one.player.exp === none.player.exp && five.player.exp > 4 * one.player.exp && five.player.exp < 6 * one.player.exp, 'the EXP rate multiplies what is earned (×1 is a player\'s own)', `${none.player.exp} ${one.player.exp} ${five.player.exp}`);
  ok(one.realm.tot.exp > 0 && five.realm.tot.exp > one.realm.tot.exp && !none.realm, 'the power counts note the EXP as it comes');
  five.command({ type: 'realm', do: 'level', n: 1 }); five.runCommands();
  ok(five.player.level === 21 && five.player.exp === 0, 'Level +1: exactly a level, whatever the rate (as it is earned: its point and all)', `${five.player.level} ${five.player.exp}`);
  five.command({ type: 'realm', do: 'level', n: 5 }); five.runCommands();
  ok(five.player.level === 26, 'Level +5: five', `${five.player.level}`);
  five.command({ type: 'realm', do: 'exp', n: 3 }); five.runCommands();
  ok(five.realm.exp === 5, 'only the rates on offer', `${five.realm.exp}`);
  five.command({ type: 'realm', do: 'exp', n: 10 }); five.runCommands();
  ok(five.realm.exp === 10 && REALM.rates.includes(10), 'the rate changes at a press');
  const lv = none.player.level;
  none.command({ type: 'realm', do: 'level', n: 5 }); none.runCommands();
  ok(none.player.level === lv, 'in any other world the realm\'s commands do nothing');
  ok(!FRIEND_CMDS.has('realm'), 'never sent online');
}
{
  // a fight: kills, damage dealt and taken counted; the panel's figures come out of them
  const w = mk({}), p = w.player;
  const map = Object.keys(MAPS).find((k) => MAPS[k].level && MAPS[k].level[0] <= 18 && MAPS[k].level[1] >= 18 && !MAPS[k].town) || 'greenwood';
  w.loadMap(map, MAPS[map].portals[0].to);
  for (let t = 0; t < 60 * 60; t++) {
    if (t % 20 === 0) { let near = null, nd = 1e9; for (const e of w.enemies) { if (e.dead || e.def.boss) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } } if (near) w.command({ type: 'attack', id: near.id }); }
    if (t % 30 === 0) for (const k of ['q', 'w', 'x', 'c']) if (p.cd[k] <= 0) { const e = w.enemies.find((x) => !x.dead); if (e) w.command({ type: 'cast', sure: true, slot: k, x: e.x, z: e.z }); }
    if (p.hp < p.stats.maxHp * 0.3) { p.hp = p.stats.maxHp; }
    w.step(CONFIG.TICK); w.events.length = 0;
  }
  const st = realmStats(w.realm, w.time, 1000);
  ok(w.realm.tot.kills > 3 && w.realm.tot.dealt > 0 && w.realm.tot.exp > 0, 'a minute of fighting: kills, damage and EXP counted', JSON.stringify(w.realm.tot));
  ok(st.killsMin > 3 && st.dps > 0 && st.expHr > 0 && st.nextMin > 0, 'the panel: kills a minute, damage a second, EXP an hour, time to the next level', JSON.stringify(st));
  ok(Math.abs(st.killsMin - w.realm.tot.kills) < 0.6, 'kills a minute over a minute is the minute\'s kills', `${st.killsMin} ${w.realm.tot.kills}`);
  w.command({ type: 'realm', do: 'clearLog' }); w.runCommands();
  ok(w.realm.log.length === 0 && w.realm.tot.kills === 0, 'counting can start again');
}
{
  // the counts keep a bounded log
  const w = mk({});
  for (let i = 0; i < 9000; i++) { w.time += 0.1; w.realmNote('dealt', 5); }
  ok(w.realm.log.length <= 4000 && w.realm.log[0][0] >= w.time - REALM.keep - 0.2 && w.realm.tot.dealt === 45000, 'the log stays small (totals kept whole)', `${w.realm.log.length}`);
}
{
  // (2.12.2) short cooldowns: a quarter of the wait; none: ready at once; normal: as a player has them
  const w = mk({}), p = w.player;
  for (const [n, want] of [[1, 'normal'], [4, 'short'], [0, 'none']]) {
    w.command({ type: 'realm', do: 'cd', n }); w.runCommands();
    // (2.15.4) measured on W: Q is free for everyone now (never more than 0.35 s)
    p.cd.w = 4; run(w, 1);
    const left = p.cd.w;
    ok(want === 'normal' ? Math.abs(left - 3) < 0.05 : want === 'short' ? Math.abs(left - 0) < 0.05 : left === 0, `cooldowns ${want}: 4 s waits ${want === 'normal' ? '3' : '0'} s more after a second`, `${left}`);
  }
  p.cd.w = 8; w.command({ type: 'realm', do: 'cd', n: 4 }); w.runCommands(); run(w, 1);
  ok(Math.abs(p.cd.w - 4) < 0.05, 'short: an 8 s wait is 2 s (4 s left after one)', `${p.cd.w}`);
  w.command({ type: 'realm', do: 'cd', n: 3 }); w.runCommands();
  ok(w.realm.cd === 4, 'only the choices on offer');
}
console.log(`realm: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
