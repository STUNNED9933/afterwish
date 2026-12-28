// (1.37) The guiding line is never without a way (src/ui/guide.js, guideFallback); the recorded music's tables agree.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { guideFallback, guideTo } from '../src/ui/guide.js';
import { MAPS, LAIRS } from '../src/sim/maps.js';
import { LEVELS_200 } from '../src/sim/levels200.js'; // (level 200) a placed Depth's room spans 3 (its boss four above the Depth)
import { RECORDED, RECORDED_FIGHT, PIECES, musicCredit, BOSS_PIECE, LAND_PIECE, MAP_PIECE, bossPiece, mapPiece } from '../src/music/recorded.js';
import { MAP_SONG, MAP_ID_SONG, FIGHT_SONG, BOSS_SONG } from '../src/music/songs.js';
import { CREDITS, BOSS_LINES, BOSS_NARRATED } from '../src/sim/story.js';
import { ENEMIES } from '../src/sim/defs.js';
import { existsSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 12 } }), p = w.player;
  for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  const town = guideFallback(w);
  ok(w.map.id === 'town' && town && town.onward && !town.fight, 'in Haven with nothing to follow: the way on, to a map', JSON.stringify(town));
  w.goMap('greenwood', 'town'); for (let i = 0; i < 240; i++) w.step(CONFIG.TICK);
  const live = w.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.def.boss && !e.def.dummy);
  const f = guideFallback(w);
  const nearest = live.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  ok(live.length > 0 && f && f.fight && Math.hypot(f.x - nearest.x, f.z - nearest.z) < 0.01, 'on the road: the nearest enemy to fight (never a boss)', JSON.stringify(f));
  for (const e of w.enemies) e.dead = true;
  const on = guideFallback(w);
  ok(on && !on.fight && on.onward, '...and with nothing left to fight, the way on', JSON.stringify(on));
  w.trial = { id: 'x' };
  ok(guideFallback(w) === null, '...not inside a trial');
}
{
  const songs = new Set([...Object.values(MAP_SONG), ...Object.values(MAP_ID_SONG), ...Object.values(FIGHT_SONG), ...Object.values(BOSS_SONG), 'haven', 'arena', 'ring', 'granted', 'primordial']);
  const none = [...songs].filter((s) => !RECORDED[s]);
  ok(none.length === 0, 'every song the game can choose has a recording', none.join(','));
  const lost = [...Object.values(RECORDED), ...Object.values(RECORDED_FIGHT)].filter((f) => !PIECES[f]);
  ok(lost.length === 0, 'every recording is a named piece', lost.join(','));
  const music = (CREDITS.find((c) => c[0] === 'Music') || [])[1] || '';
  const uncredited = Object.values(PIECES).filter((x) => !music.includes(x.title)).map((x) => x.title);
  ok(uncredited.length === 0 && music.includes('Scott Buckley') && music.includes('CC-BY 4.0'), 'the credits name every piece, its composer and its licence', uncredited.join(','));
  const missing = Object.keys(PIECES).filter((f) => !existsSync(new URL(`../assets/music/${f}.mp3`, import.meta.url)));
  ok(missing.length === 0, 'every piece is in assets/music', missing.join(','));
  // (2.39.0) each boss its own, each land its own
  const all = Object.keys(ENEMIES).filter((k) => ENEMIES[k].boss), quietOnes = all.filter((k) => !BOSS_PIECE[k]);
  ok(!quietOnes.length, 'every boss has a piece of its own', quietOnes.join());
  const count = {}; for (const k of all) { const f = (BOSS_PIECE[k] || [])[0]; count[f] = (count[f] || 0) + 1; }
  ok(Math.max(...Object.values(count)) <= 2 && Object.keys(count).length >= 20, 'no piece opens more than two bosses', JSON.stringify(count));
  const no = [...Object.values(BOSS_PIECE).flat().filter((f) => f !== 'sync'), ...Object.values(LAND_PIECE), ...Object.values(MAP_PIECE)].filter((f) => !PIECES[f]);
  ok(!no.length, 'and each is a named piece', no.join());
  ok(bossPiece('boss3', 1, 3).file === 'blackmoor-colossus' && bossPiece('boss3', 3, 3).file === 'blackmoor-colossus-choir' && bossPiece('boss3', 3, 3).sync === 'blackmoor-colossus' && bossPiece('boss', 3, 3).file === 'the-fury' && bossPiece('nobody') === null, 'a boss with a second piece brings it in with its last bar, in step where it is the same one');
  ok(new Set(Object.values(LAND_PIECE)).size === Object.keys(LAND_PIECE).length && Object.keys(MAP_PIECE).every((id) => MAPS[id]) && mapPiece(MAPS.dunes) === 'shifting-sands' && mapPiece(MAPS.town) === null, 'no two lands share one', Object.keys(MAP_PIECE).filter((id) => !MAPS[id]).join());
  ok(musicCredit().includes("'Chronicle'"), 'the credit line is built from the pieces');
}
{ // (1.37) every boss greets you and speaks again half way; and what it says is truly sent as a 'bossLine'
  const bosses = Object.keys(ENEMIES).filter((k) => ENEMIES[k].boss);
  const mute = bosses.filter((b) => !(BOSS_LINES[b] && BOSS_LINES[b].intro && BOSS_LINES[b].death));
  ok(bosses.length >= 28 && mute.length === 0, 'every boss has a greeting and last words', mute.join(','));
  ok([...BOSS_NARRATED].every((b) => ENEMIES[b] && ENEMIES[b].boss), 'the ones that are told and not spoken are bosses');
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 35 } }), p = w.player;
  w.goMap('wardengate', 'keep');
  const said = [];
  const run = (n) => { for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); for (const ev of w.events) if (ev.type === 'bossLine') said.push(ev); w.events.length = 0; } };
  run(120);
  const b = w.enemies.find((e) => e.def.boss);
  p.hp = p.stats.maxHp = 1e9;
  ok(b && w.enemies.length === 1 && said.length === 1 && said[0].key === 'intro' && said[0].text === BOSS_LINES.boss.intro && said[0].name === 'The Warden' && said[0].boss === 'boss' && !said[0].told, 'walk into its room and it greets you, once (1.38: the Warden is alone in the Barred Gate)', JSON.stringify(said.map((s) => s.key)));
  p.x = b.x - 5; w.hitEnemy(b, 1, { source: 'q' });
  // (2.16.0) longer: its signature (6 s held still) and a Break or two (6 s down) can come first now (sim/bossing.js)
  // (2.16.8) a boss with phases has a bar a phase (sim/bossing.js PHASES): under 60% the Warden's first bar is under 20%
  // and it changes phase, with a line ('phase2') and another between ('shift2'); its old 'half' line, said when it next
  // swings, may not come before then. Either is it speaking again.
  const again = (s) => s.key === 'half' || s.key === 'phase2';
  for (let i = 0; i < 240 && !said.some(again); i++) { b.hp = b.maxHp * 0.5; run(15); }
  ok(said.some(again), '...and speaks again below 60% of its health', said.map((s) => s.key).join(','));
}
{ // (1.38) boss rooms: the guide leads to the door, then to the boss; out again by the door
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 38, visited: ['town', 'greenwood', 'fen', 'ridge', 'keep', 'wardengate'] } }), p = w.player;
  ok(Object.keys(LAIRS).length === 26 /* (level 200) with the Far Lands' eight; (28 Dec) and Caelum's four */ && Object.entries(LAIRS).every(([par, [id]]) => MAPS[id].lairOf === par && MAPS[par].lair === id && !MAPS[par].boss && MAPS[id].boss === MAPS[par].lairBoss && MAPS[id].level === MAPS[par].level && (MAPS[id].levelSpan === MAPS[par].levelSpan || (LEVELS_200[par] != null && MAPS[id].levelSpan === 3)) && (MAPS[id].deep || 0) === (MAPS[par].deep || 0) && !Object.keys(MAPS[id].roster).length), 'twenty-six bosses (with the Far Lands\' eight and Caelum\'s four) have a room of their own, at their old map\'s level (and Depth), with no one else in it');
  w.loadMap('keep', 'ridge'); for (let i = 0; i < 5; i++) w.step(CONFIG.TICK);
  const door = w.map.portals.find((g) => g.door);
  const t = guideTo(w, [{ map: 'wardengate' }]);
  ok(door && t && t.portal === 'wardengate' && t.x === door.x && t.z === door.z, 'on the Keep, the way to the Warden is the door in the middle', JSON.stringify(t));
  w.loadMap('town', 'greenwood'); for (let i = 0; i < 5; i++) w.step(CONFIG.TICK);
  // (15 Dec) the Waygate reaches any map walked into: straight to the Keep (never into its boss room)
  const near = guideTo(w, [{ map: 'wardengate' }]);
  ok(near && near.gate === 'keep', '(15 Dec) from Haven, the Keep walked into: the Waygate to the Keep, then the door', JSON.stringify(near));
  CONFIG.WAY_TOWNS = true; // (the towns-only rule, still a switch: checked as it was)
  const far = guideTo(w, [{ map: 'wardengate' }]);
  // (1.92) the Waygate reaches towns only: on foot until the Marches' town is found, then by the Waygate to it
  ok(far && far.portal === 'greenwood' && !far.gate, 'from Haven with no town found in the Marches: on foot, out by the Greenwood', JSON.stringify(far));
  p.visited.push('charwick');
  const far2 = guideTo(w, [{ map: 'wardengate' }]);
  ok(far2 && far2.gate === 'charwick', "with Charwick found: the Waygate to Charwick (never to the Keep itself, nor into the room)", JSON.stringify(far2));
  w.loadMap('greenwood', 'town'); for (let i = 0; i < 5; i++) w.step(CONFIG.TICK);
  const st = guideTo(w, [{ map: 'wardengate' }]);
  ok(st && st.stone === 'charwick', 'and from out on the road, a waystone to Charwick', JSON.stringify(st));
  w.command({ type: 'travel', to: 'wardengate' }); w.step(CONFIG.TICK); w.step(CONFIG.TICK);
  ok(w.map.id === 'greenwood', '...and the Waygate will not take you into a boss\'s room');
  CONFIG.WAY_TOWNS = false;
  w.loadMap('keep', 'ridge'); w.step(CONFIG.TICK); w.step(CONFIG.TICK); p.x = p.px = door.x; p.z = p.pz = door.z; p.moveTarget = null;
  for (let i = 0; i < 600 && w.map.id === 'keep'; i++) w.step(CONFIG.TICK);
  ok(w.map.id === 'wardengate' && w.enemies.length === 1 && w.enemies[0].def.boss && Math.hypot(p.x, p.z) > 18, 'stand in the door and you are in the room, by its entrance, the boss alone in the middle', `${w.map.id} ${w.enemies.length} ${Math.hypot(p.x, p.z).toFixed(1)}`);
  w.step(CONFIG.TICK); const out = w.map.portals[0]; p.x = p.px = out.x; p.z = p.pz = out.z; p.moveTarget = null;
  for (let i = 0; i < 600 && w.map.id !== 'keep'; i++) w.step(CONFIG.TICK);
  const d = Math.hypot(p.x - door.x, p.z - door.z);
  ok(w.map.id === 'keep' && d > 3.5 && d < 8 && Number.isFinite(p.x), 'the way out leads back to the door, a few steps from it (not on it)', `${w.map.id} ${d.toFixed(1)}`);
  for (let i = 0; i < 300; i++) w.step(CONFIG.TICK);
  ok(w.map.id === 'keep', '...and standing there does not take you back in');
}
{ // (1.41) the Deep's rooms are at their map's Depth
  const { DEEP } = await import('../src/sim/endgame.js');
  const w = new World({ seed: 9, mode: 'explore', cls: 'warrior', save: { v: 2, level: 100, rebirth: { n: 1, ember: 999, deepMax: 10 } } }), p = w.player;
  w.loadMap('deep6', 'town'); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  const door = w.map.portals.find((g) => g.door);
  ok(w.depthNow() === 6 && door && door.to === 'feverend' && w.map.portals[0].to === 'town' && !w.enemies.some((e) => e.def.boss) && w.enemies.length > 5, 'the Ashen Deep keeps its enemies and its way home, and has a door in the middle');
  p.x = p.px = door.x; p.z = p.pz = door.z; p.moveTarget = null;
  for (let i = 0; i < 600 && w.map.id === 'deep6'; i++) w.step(CONFIG.TICK);
  const c = w.enemies[0];
  ok(w.map.id === 'feverend' && w.depthNow() === 6 && w.enemies.length === 1 && c.type === 'cinder' && c.ember === DEEP.depths[6].ember && c.level === MAPS.feverend.level + MAPS.feverend.levelSpan + 1 && c.level === 164 && w.worldTier() === 5, 'through it: the Cinder alone, at Depth VI (its Ember asked, level 164 (level 200: four above Depth VI), tier V)', `${w.map.id} depth ${w.depthNow()} ${w.enemies.length}`);
  ok(w.homeOf('town') !== undefined && w.map.portals.length === 1 && w.map.portals[0].to === 'deep6', '...and the only way out is back to the Ashen Deep');
}
console.log(`guide and music: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
