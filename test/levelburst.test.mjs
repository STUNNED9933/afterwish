// (15 Dec) The level-up burst. Ko Ko: "Maplestory had this level up animation that would explode and kill all nearby
// enemies, which felt very rewarding and satisfying. This game when you level it feels very dry, and unrewarding."
// Ordinary enemies near the hero fall (with their EXP), an elite loses CONFIG.LEVEL_BURST.elite of its health, a boss is
// untouched, enemies past the edge are untouched, and the hero is healed to full. Not in town, the arena or a trial.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { expToNext } from '../src/sim/defs.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const B = CONFIG.LEVEL_BURST;

const w = new World({ seed: 4, mode: 'explore', cls: 'mage', save: { v: 2, level: 4 } });
for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
w.loadMap('greenwood', 'town');
const p = w.player;
for (const e of w.enemies) e.dead = true;
const type = w.enemies[0].type;
const near = [0, 1, 2, 3].map((i) => w.spawnEnemy(type, { x: p.x + Math.cos(i * 1.6) * 3, z: p.z + Math.sin(i * 1.6) * 3, level: 4 }));
const elite = w.spawnEnemy(type, { x: p.x + 4, z: p.z + 2, level: 4 }); elite.elite = ['swift'];
const boss = w.spawnEnemy('boss', { x: p.x - 4, z: p.z - 3, level: 4 });
const far = w.spawnEnemy(type, { x: p.x, z: p.z + B.south + 6, level: 4 }); // (south, past the bottom of the screen)
const wide = w.spawnEnemy(type, { x: p.x + B.sideS + 2, z: p.z - B.north + 3, level: 4 }); // (near the top corner: on screen)
for (let i = 0; i < 80; i++) w.step(CONFIG.TICK); // (past their rising)
for (const e of [...near, elite, boss, far, wide]) { e.aggro = false; }
const hb = boss.hp, he = elite.hp, hf = far.hp;
p.hp = p.stats.maxHp * 0.3;
w.events.length = 0;
w.gainExp(expToNext(p.level) - p.exp + 1);
const ev = w.events.find((e) => e.type === 'levelBurst');
ok(p.level === 5, 'the hero levels up');
ok(ev && ev.killed >= near.length, 'the burst: every ordinary enemy near the hero falls', ev ? String(ev.killed) : 'no burst');
ok(near.every((e) => e.dead), '...all of them');
ok(!elite.dead && Math.abs(elite.hp - (he - elite.maxHp * B.elite)) < elite.maxHp * 0.02, `an elite loses ${B.elite * 100}% of its health`, `${he} -> ${elite.hp} of ${elite.maxHp}`);
ok(boss.hp === hb && !boss.dead, 'a boss is not touched');
ok(far.hp === hf && !far.dead, 'one off the screen (south of it) is not touched');
ok(wide.dead, 'one near the top corner of the screen falls: the burst is as wide as the screen');
ok(p.hp >= p.stats.maxHp - 1, 'the hero is healed to full', `${p.hp | 0} / ${p.stats.maxHp | 0}`);
ok(w.events.filter((e) => e.type === 'levelBurst').length === 1, 'one burst, however many levels its kills bring');
// several levels at once: still one burst
const w2 = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 2 } });
for (let i = 0; i < 3; i++) w2.step(CONFIG.TICK);
w2.loadMap('greenwood', 'town'); w2.events.length = 0;
w2.gainExp(expToNext(2) + expToNext(3) + expToNext(4));
ok(w2.player.level >= 5 && w2.events.filter((e) => e.type === 'levelBurst').length === 1, 'three levels at once: one burst');
// not in town
const w3 = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: { v: 2, level: 2 } });
for (let i = 0; i < 3; i++) w3.step(CONFIG.TICK);
w3.events.length = 0; w3.gainExp(expToNext(2));
ok(w3.inTown(w3.player) ? !w3.events.some((e) => e.type === 'levelBurst') : true, 'in town: no burst');
console.log(`levelburst: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
