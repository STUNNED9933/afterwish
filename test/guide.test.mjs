// (1.37) The guiding line is never without a way (src/ui/guide.js, guideFallback); the recorded music's tables agree.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { guideFallback } from '../src/ui/guide.js';
import { RECORDED, RECORDED_FIGHT, PIECES, musicCredit } from '../src/music/recorded.js';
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
  ok(musicCredit().includes("'Chronicle'"), 'the credit line is built from the pieces');
}
{ // (1.37) every boss greets you and speaks again half way; and what it says is truly sent as a 'bossLine'
  const bosses = Object.keys(ENEMIES).filter((k) => ENEMIES[k].boss);
  const mute = bosses.filter((b) => !(BOSS_LINES[b] && BOSS_LINES[b].intro && BOSS_LINES[b].death));
  ok(bosses.length >= 28 && mute.length === 0, 'every boss has a greeting and last words', mute.join(','));
  ok([...BOSS_NARRATED].every((b) => ENEMIES[b] && ENEMIES[b].boss), 'the ones that are told and not spoken are bosses');
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 35 } }), p = w.player;
  w.goMap('keep', 'ridge');
  const said = [];
  const run = (n) => { for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); for (const ev of w.events) if (ev.type === 'bossLine') said.push(ev); w.events.length = 0; } };
  run(120);
  const b = w.enemies.find((e) => e.def.boss);
  ok(b && said.length === 0, 'far from the Warden, nothing is said yet');
  p.x = b.x - 16; p.z = b.z; p.hp = p.stats.maxHp = 1e9; run(30);
  ok(said.length === 1 && said[0].key === 'intro' && said[0].text === BOSS_LINES.boss.intro && said[0].name === 'The Warden' && said[0].boss === 'boss' && !said[0].told, 'come near and it greets you, once', JSON.stringify(said.map((s) => s.key)));
  p.x = b.x - 5; w.hitEnemy(b, 1, { source: 'q' });
  for (let i = 0; i < 80 && !said.some((s) => s.key === 'half'); i++) { b.hp = b.maxHp * 0.5; run(15); }
  ok(said.some((s) => s.key === 'half'), '...and speaks again below 60% of its health', said.map((s) => s.key).join(','));
}
console.log(`guide and music: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
